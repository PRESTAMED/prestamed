import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ConsentRecord, JobStatus, NewJob, NewRegistration, OutboxJob, Registration, RegisterResult, Store } from "./types";

/**
 * Adaptateur Supabase (PostgreSQL, région Paris eu-west-3 à valider).
 * Utilise la clé service_role CÔTÉ SERVEUR UNIQUEMENT ; RLS activée sans politique publique.
 * Schéma et fonctions : supabase/migrations/0001_init.sql
 */

type Row = Record<string, unknown>;

const toRegistration = (r: Row): Registration => ({
  id: r.id as string,
  eventId: r.event_id as string,
  email: r.email as string,
  firstName: r.first_name as string,
  lastName: r.last_name as string,
  company: r.company as string,
  jobFunction: (r.job_function as string | null) ?? null,
  marketingOptIn: r.marketing_opt_in as boolean,
  utm: (r.utm as Registration["utm"]) ?? null,
  attended: (r.attended as boolean | null) ?? null,
  createdAt: r.created_at as string,
});

const toJob = (r: Row): OutboxJob => ({
  id: r.id as string,
  dedupeKey: r.dedupe_key as string,
  type: r.type as OutboxJob["type"],
  eventId: r.event_id as string,
  registrationId: r.registration_id as string,
  runAt: r.run_at as string,
  status: r.status as JobStatus,
  attempts: r.attempts as number,
  lastError: (r.last_error as string | null) ?? null,
  lockedUntil: (r.locked_until as string | null) ?? null,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const jobRow = (j: NewJob) => ({
  dedupe_key: j.dedupeKey,
  type: j.type,
  event_id: j.eventId,
  registration_id: j.registrationId,
  run_at: j.runAt,
});

export class SupabaseStore implements Store {
  private db: SupabaseClient;

  constructor(url: string, serviceKey: string) {
    this.db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  private check<T>(res: { data: T; error: { message: string } | null }): T {
    if (res.error) throw new Error(`Supabase : ${res.error.message}`);
    return res.data;
  }

  async register(
    reg: NewRegistration,
    consents: Omit<ConsentRecord, "id" | "registrationId" | "createdAt">[],
    jobsFor: (registrationId: string) => NewJob[],
  ): Promise<RegisterResult> {
    // Les jobs dépendent de l'id : on passe un gabarit avec un jeton remplacé côté SQL.
    const TOKEN = "00000000-0000-0000-0000-000000000000";
    const templates = jobsFor(TOKEN).map((j) => ({ ...jobRow(j), dedupe_key: j.dedupeKey }));
    const data = this.check(
      await this.db.rpc("register_for_event", {
        p_event_id: reg.eventId,
        p_email: reg.email,
        p_first_name: reg.firstName,
        p_last_name: reg.lastName,
        p_company: reg.company,
        p_job_function: reg.jobFunction,
        p_marketing_opt_in: reg.marketingOptIn,
        p_utm: reg.utm,
        p_consents: consents,
        p_jobs: templates,
        p_id_token: TOKEN,
      }),
    ) as Row[];
    const row = data[0];
    if (!row) throw new Error("Supabase : register_for_event n'a rien renvoyé");
    return { registration: toRegistration(row.registration as Row), created: row.created as boolean };
  }

  async getRegistration(id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const data = this.check(await this.db.from("registrations").select("*").eq("id", id).maybeSingle());
    return data ? toRegistration(data as Row) : null;
  }

  async listRegistrations(eventId: string) {
    const data = this.check(await this.db.from("registrations").select("*").eq("event_id", eventId));
    return (data as Row[]).map(toRegistration);
  }

  async enqueueJobs(jobs: NewJob[]) {
    if (!jobs.length) return 0;
    const data = this.check(
      await this.db.from("outbox").upsert(jobs.map(jobRow), { onConflict: "dedupe_key", ignoreDuplicates: true }).select("id"),
    );
    return (data as Row[] | null)?.length ?? 0;
  }

  async claimDueJobs(now: Date, limit: number, lockMs: number) {
    const data = this.check(
      await this.db.rpc("claim_outbox_jobs", { p_now: now.toISOString(), p_limit: limit, p_lock_ms: lockMs }),
    );
    return (data as Row[]).map(toJob);
  }

  async updateJob(id: string, patch: Partial<OutboxJob>) {
    const row: Row = { updated_at: new Date().toISOString() };
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.attempts !== undefined) row.attempts = patch.attempts;
    if (patch.lastError !== undefined) row.last_error = patch.lastError;
    if (patch.lockedUntil !== undefined) row.locked_until = patch.lockedUntil;
    if (patch.runAt !== undefined) row.run_at = patch.runAt;
    this.check(await this.db.from("outbox").update(row).eq("id", id));
  }

  async listJobs(eventId?: string) {
    let q = this.db.from("outbox").select("*");
    if (eventId) q = q.eq("event_id", eventId);
    return (this.check(await q) as Row[]).map(toJob);
  }

  async incrementCounter(eventId: string, name: string, day: string) {
    this.check(await this.db.rpc("increment_counter", { p_event_id: eventId, p_name: name, p_day: day }));
  }

  async getCounters(eventId: string) {
    const data = this.check(await this.db.from("metric_counters").select("name,count").eq("event_id", eventId)) as Row[];
    const out: Record<string, number> = {};
    for (const r of data) out[r.name as string] = (out[r.name as string] ?? 0) + Number(r.count);
    return out;
  }

  async setAttendance(eventId: string, attendedEmails: Set<string>) {
    const regs = await this.listRegistrations(eventId);
    let matched = 0;
    for (const r of regs) {
      const attended = attendedEmails.has(r.email);
      if (attended) matched++;
      this.check(await this.db.from("registrations").update({ attended }).eq("id", r.id));
    }
    return { matched };
  }

  async purgeEvent(eventId: string) {
    const data = this.check(await this.db.from("registrations").delete().eq("event_id", eventId).select("id")) as Row[];
    this.check(await this.db.from("outbox").delete().eq("event_id", eventId));
    return data.length; // consentements supprimés en cascade
  }

  async healthCheck() {
    this.check(await this.db.from("events").select("id").limit(1));
  }
}
