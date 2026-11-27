import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { ConsentRecord, NewJob, NewRegistration, OutboxJob, Registration, RegisterResult, Store } from "./types";

interface Data {
  registrations: Registration[];
  consents: ConsentRecord[];
  jobs: OutboxJob[];
  counters: { eventId: string; name: string; day: string; count: number }[];
}

const empty = (): Data => ({ registrations: [], consents: [], jobs: [], counters: [] });

/**
 * Stockage fichier JSON — DÉVELOPPEMENT ET RECETTE LOCALE UNIQUEMENT.
 * Mono-processus : un verrou en mémoire sérialise les écritures ; écriture atomique (tmp + rename).
 * Refusé en production (voir store/index.ts).
 */
export class FileStore implements Store {
  private file: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(dir: string) {
    this.file = path.join(dir, "store.json");
  }

  private async read(): Promise<Data> {
    try {
      return { ...empty(), ...(JSON.parse(await fs.readFile(this.file, "utf8")) as Data) };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return empty();
      throw e;
    }
  }

  private async write(data: Data) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, this.file);
  }

  private tx<T>(fn: (d: Data) => T | Promise<T>, mutate = true): Promise<T> {
    const run = this.queue.then(async () => {
      const data = await this.read();
      const result = await fn(data);
      if (mutate) await this.write(data);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private insertJobs(d: Data, jobs: NewJob[]): number {
    const now = new Date().toISOString();
    let n = 0;
    for (const j of jobs) {
      if (d.jobs.some((x) => x.dedupeKey === j.dedupeKey)) continue;
      d.jobs.push({ ...j, id: randomUUID(), status: "pending", attempts: 0, lastError: null, lockedUntil: null, createdAt: now, updatedAt: now });
      n++;
    }
    return n;
  }

  register(
    reg: NewRegistration,
    consents: Omit<ConsentRecord, "id" | "registrationId" | "createdAt">[],
    jobsFor: (registrationId: string) => NewJob[],
  ): Promise<RegisterResult> {
    return this.tx((d) => {
      const existing = d.registrations.find((r) => r.eventId === reg.eventId && r.email === reg.email);
      if (existing) return { registration: existing, created: false };
      const now = new Date().toISOString();
      const registration: Registration = { ...reg, id: randomUUID(), attended: null, createdAt: now };
      d.registrations.push(registration);
      for (const c of consents) d.consents.push({ ...c, id: randomUUID(), registrationId: registration.id, createdAt: now });
      this.insertJobs(d, jobsFor(registration.id));
      return { registration, created: true };
    });
  }

  getRegistration(id: string) {
    return this.tx((d) => d.registrations.find((r) => r.id === id) ?? null, false);
  }

  listRegistrations(eventId: string) {
    return this.tx((d) => d.registrations.filter((r) => r.eventId === eventId), false);
  }

  enqueueJobs(jobs: NewJob[]) {
    return this.tx((d) => this.insertJobs(d, jobs));
  }

  claimDueJobs(now: Date, limit: number, lockMs: number) {
    return this.tx((d) => {
      const iso = now.toISOString();
      for (const j of d.jobs) {
        const stale = j.lockedUntil !== null && j.lockedUntil < iso;
        if (stale && j.status === "sending") {
          j.status = "needs_review";
          j.lastError = "Envoi interrompu : issue incertaine, vérifier dans Brevo avant toute relance.";
          j.lockedUntil = null;
          j.updatedAt = iso;
        } else if (stale && j.status === "processing") {
          j.status = "pending";
          j.lockedUntil = null;
          j.updatedAt = iso;
        }
      }
      const due = d.jobs
        .filter((j) => j.status === "pending" && j.runAt <= iso)
        .sort((a, b) => a.runAt.localeCompare(b.runAt))
        .slice(0, limit);
      const lockedUntil = new Date(now.getTime() + lockMs).toISOString();
      for (const j of due) {
        j.status = "processing";
        j.lockedUntil = lockedUntil;
        j.updatedAt = iso;
      }
      return due.map((j) => ({ ...j }));
    });
  }

  updateJob(id: string, patch: Partial<OutboxJob>) {
    return this.tx((d) => {
      const j = d.jobs.find((x) => x.id === id);
      if (j) Object.assign(j, patch, { updatedAt: new Date().toISOString() });
    });
  }

  listJobs(eventId?: string) {
    return this.tx((d) => d.jobs.filter((j) => !eventId || j.eventId === eventId), false);
  }

  incrementCounter(eventId: string, name: string, day: string) {
    return this.tx((d) => {
      const c = d.counters.find((x) => x.eventId === eventId && x.name === name && x.day === day);
      if (c) c.count++;
      else d.counters.push({ eventId, name, day, count: 1 });
    });
  }

  getCounters(eventId: string) {
    return this.tx((d) => {
      const out: Record<string, number> = {};
      for (const c of d.counters) if (c.eventId === eventId) out[c.name] = (out[c.name] ?? 0) + c.count;
      return out;
    }, false);
  }

  setAttendance(eventId: string, attendedEmails: Set<string>) {
    return this.tx((d) => {
      let matched = 0;
      for (const r of d.registrations) {
        if (r.eventId !== eventId) continue;
        r.attended = attendedEmails.has(r.email);
        if (r.attended) matched++;
      }
      return { matched };
    });
  }

  purgeEvent(eventId: string) {
    return this.tx((d) => {
      const ids = new Set(d.registrations.filter((r) => r.eventId === eventId).map((r) => r.id));
      d.registrations = d.registrations.filter((r) => !ids.has(r.id));
      d.consents = d.consents.filter((c) => !ids.has(c.registrationId));
      d.jobs = d.jobs.filter((j) => j.eventId !== eventId);
      return ids.size;
    });
  }

  async healthCheck() {
    await this.read();
  }
}
