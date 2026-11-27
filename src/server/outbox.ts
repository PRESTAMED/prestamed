import { allEventsForChecks, getEventById } from "@/config";
import type { WebinarEvent } from "@/config/types";
import { eventEnd, eventStart } from "@/lib/datetime";
import { BrevoError, sendEmail, upsertContact } from "./brevo";
import { confirmationEmail, reminderEmail, replayEmail, type EmailContext } from "./emails/templates";
import { absolute, confirmationPath, eventPath, icsPath, replayLinkForEmail, teamsJoinUrl } from "./links";
import { getStore } from "./store";
import type { NewJob, OutboxJob, Registration } from "./store/types";

export const MAX_ATTEMPTS = 5;
const LOCK_MS = 2 * 60_000;
const H = 3600_000;

/** Jobs créés à l'inscription. Les rappels déjà passés ne sont pas créés. */
export function jobsForNewRegistration(event: WebinarEvent, registrationId: string, now = new Date()): NewJob[] {
  const base = { eventId: event.id, registrationId };
  const iso = now.toISOString();
  const jobs: NewJob[] = [
    { ...base, type: "brevo.upsert_contact", dedupeKey: `brevo.upsert_contact:${registrationId}`, runAt: iso },
    { ...base, type: "email.confirmation", dedupeKey: `email.confirmation:${registrationId}`, runAt: iso },
  ];
  const start = eventStart(event);
  if (start) {
    const j1 = new Date(start.getTime() - 24 * H);
    const h1 = new Date(start.getTime() - 1 * H);
    // J-1 inutile si l'inscription a lieu moins de 2 h avant l'heure prévue du rappel.
    if (j1.getTime() - now.getTime() > 2 * H)
      jobs.push({ ...base, type: "email.reminder_j1", dedupeKey: `email.reminder_j1:${registrationId}`, runAt: j1.toISOString() });
    if (h1.getTime() > now.getTime())
      jobs.push({ ...base, type: "email.reminder_h1", dedupeKey: `email.reminder_h1:${registrationId}`, runAt: h1.toISOString() });
  }
  return jobs;
}

function contextFor(event: WebinarEvent, reg: Registration): EmailContext {
  return {
    event,
    firstName: reg.firstName,
    eventUrl: absolute(eventPath(event)),
    confirmationUrl: absolute(confirmationPath(event)),
    icsUrl: absolute(icsPath(event)),
    joinUrl: teamsJoinUrl(event),
    replayUrl: replayLinkForEmail(event),
  };
}

export interface ProcessReport {
  claimed: number;
  sent: number;
  retried: number;
  failed: number;
  needsReview: number;
  cancelled: number;
  rescheduled: number;
}

type Outcome = keyof Omit<ProcessReport, "claimed">;

async function handle(job: OutboxJob, now: Date): Promise<Outcome> {
  const store = getStore();
  const event = getEventById(job.eventId);
  const reg = await store.getRegistration(job.registrationId);
  if (!event || !reg) {
    await store.updateJob(job.id, { status: "cancelled", lockedUntil: null, lastError: "Événement ou inscription introuvable" });
    return "cancelled";
  }

  if (job.type === "brevo.upsert_contact") {
    try {
      await upsertContact({
        email: reg.email,
        firstName: reg.firstName,
        lastName: reg.lastName,
        company: reg.company,
        jobFunction: reg.jobFunction,
        eventId: event.id,
        // Liste marketing uniquement avec consentement explicite.
        listIds: [event.brevo.listId, reg.marketingOptIn ? Number(process.env.BREVO_MARKETING_LIST_ID) || null : null].filter(
          (x): x is number => typeof x === "number",
        ),
      });
      await store.updateJob(job.id, { status: "sent", lockedUntil: null, lastError: null, attempts: job.attempts + 1 });
      return "sent";
    } catch (e) {
      return retryOrFail(job, e, now);
    }
  }

  // Rappels : recalcul à partir de la config courante (si la date a changé entre-temps).
  const start = eventStart(event);
  if (job.type === "email.reminder_j1" || job.type === "email.reminder_h1") {
    if (!start || now >= start) {
      await store.updateJob(job.id, { status: "cancelled", lockedUntil: null, lastError: "Rappel devenu sans objet" });
      return "cancelled";
    }
    const due = new Date(start.getTime() - (job.type === "email.reminder_j1" ? 24 : 1) * H);
    if (now.getTime() < due.getTime() - 60_000) {
      await store.updateJob(job.id, { status: "pending", lockedUntil: null, runAt: due.toISOString() });
      return "rescheduled";
    }
  }
  if (job.type === "email.replay" && event.replay.status !== "available") {
    await store.updateJob(job.id, { status: "cancelled", lockedUntil: null, lastError: "Replay non disponible" });
    return "cancelled";
  }
  if (job.type === "email.confirmation") {
    const end = eventEnd(event);
    if (end && now > end) {
      await store.updateJob(job.id, { status: "cancelled", lockedUntil: null, lastError: "Événement terminé" });
      return "cancelled";
    }
  }

  const ctx = contextFor(event, reg);
  const content =
    job.type === "email.confirmation"
      ? confirmationEmail(ctx)
      : job.type === "email.reminder_j1"
        ? reminderEmail(ctx, "j1")
        : job.type === "email.reminder_h1"
          ? reminderEmail(ctx, "h1")
          : replayEmail(ctx);

  // Point de non-retour : au-delà, un échec silencieux mène à needs_review, jamais à un renvoi automatique.
  await store.updateJob(job.id, { status: "sending", attempts: job.attempts + 1, lockedUntil: new Date(now.getTime() + LOCK_MS).toISOString() });
  try {
    await sendEmail({
      ...content,
      to: { email: reg.email, name: `${reg.firstName} ${reg.lastName}` },
      tags: [event.id, job.type],
      dedupeKey: job.dedupeKey,
    });
    await store.updateJob(job.id, { status: "sent", lockedUntil: null, lastError: null });
    return "sent";
  } catch (e) {
    if (e instanceof BrevoError && e.ambiguous) {
      await store.updateJob(job.id, { status: "needs_review", lockedUntil: null, lastError: e.message });
      return "needsReview";
    }
    return retryOrFail({ ...job, attempts: job.attempts }, e, now);
  }
}

async function retryOrFail(job: OutboxJob, e: unknown, now: Date): Promise<Outcome> {
  const store = getStore();
  const attempts = job.attempts + 1;
  const retryable = !(e instanceof BrevoError) || e.retryable;
  const message = (e as Error).message?.slice(0, 500) ?? "Erreur inconnue";
  if (retryable && attempts < MAX_ATTEMPTS) {
    const backoffMs = Math.min(60, 2 ** attempts) * 60_000; // 2, 4, 8, 16 min…
    await store.updateJob(job.id, {
      status: "pending",
      attempts,
      lastError: message,
      lockedUntil: null,
      runAt: new Date(now.getTime() + backoffMs).toISOString(),
    });
    return "retried";
  }
  await store.updateJob(job.id, { status: "failed", attempts, lastError: message, lockedUntil: null });
  return "failed";
}

export async function processOutbox(opts: { now?: Date; limit?: number } = {}): Promise<ProcessReport> {
  const now = opts.now ?? new Date();
  const jobs = await getStore().claimDueJobs(now, opts.limit ?? 50, LOCK_MS);
  const report: ProcessReport = { claimed: jobs.length, sent: 0, retried: 0, failed: 0, needsReview: 0, cancelled: 0, rescheduled: 0 };
  for (const job of jobs) {
    try {
      report[await handle(job, now)]++;
    } catch (e) {
      // Erreur de stockage : le verrou expirera et le job sera repris (ou passé en needs_review s'il était en envoi).
      console.error("[outbox] erreur de traitement", job.type, (e as Error).message);
    }
  }
  return report;
}

/** Programme l'e-mail « replay disponible » (une seule fois par inscrit grâce à dedupeKey). */
export async function enqueueReplayNotifications(now = new Date()): Promise<number> {
  const store = getStore();
  let n = 0;
  for (const event of allEventsForChecks()) {
    const r = event.replay;
    if (r.status !== "available" || !r.notifyRegistrants || !r.diffusionAuthorized) continue;
    const regs = await store.listRegistrations(event.id);
    n += await store.enqueueJobs(
      regs.map((reg) => ({
        type: "email.replay" as const,
        eventId: event.id,
        registrationId: reg.id,
        dedupeKey: `email.replay:${reg.id}`,
        runAt: now.toISOString(),
      })),
    );
  }
  return n;
}

/** Politique de conservation : purge des inscriptions N jours après la fin de l'événement. */
export async function applyRetention(now = new Date()): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const event of allEventsForChecks()) {
    const end = eventEnd(event);
    if (!end) continue;
    const limit = end.getTime() + event.retention.deleteRegistrationsAfterDays * 24 * H;
    if (now.getTime() > limit) out[event.id] = await getStore().purgeEvent(event.id);
  }
  return out;
}
