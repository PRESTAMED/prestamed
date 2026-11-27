import type { Utm } from "@/lib/validation";

export interface Registration {
  id: string; // UUID opaque
  eventId: string;
  email: string; // normalisé (minuscules)
  firstName: string;
  lastName: string;
  company: string;
  jobFunction: string | null;
  marketingOptIn: boolean;
  utm: Utm | null;
  attended: boolean | null; // null = donnée de présence non importée
  createdAt: string;
}

export type ConsentKind = "privacy_notice" | "marketing";

export interface ConsentRecord {
  id: string;
  registrationId: string;
  kind: ConsentKind;
  granted: boolean;
  version: string;
  createdAt: string;
}

export type JobType =
  | "brevo.upsert_contact"
  | "email.confirmation"
  | "email.reminder_j1"
  | "email.reminder_h1"
  | "email.replay";

/**
 * pending      : à traiter (runAt atteint)
 * processing   : réservé par un worker (verrou lockedUntil)
 * sending      : appel d'envoi e-mail en cours — si le worker meurt ici, le job passe en needs_review
 *                (jamais renvoyé automatiquement : garantie « au plus une fois » pour les e-mails)
 * sent         : terminé
 * failed       : échec définitif après N tentatives
 * needs_review : issue incertaine, à vérifier manuellement dans Brevo avant toute relance
 * cancelled    : devenu sans objet (ex. rappel après le début du webinaire)
 */
export type JobStatus = "pending" | "processing" | "sending" | "sent" | "failed" | "needs_review" | "cancelled";

export interface OutboxJob {
  id: string;
  dedupeKey: string; // unique : empêche toute double création
  type: JobType;
  eventId: string;
  registrationId: string;
  runAt: string;
  status: JobStatus;
  attempts: number;
  lastError: string | null;
  lockedUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NewJob = Pick<OutboxJob, "dedupeKey" | "type" | "eventId" | "registrationId" | "runAt">;

export type NewRegistration = Omit<Registration, "id" | "createdAt" | "attended">;

export interface RegisterResult {
  registration: Registration;
  created: boolean;
}

export interface Store {
  /** Atomique : inscription + consentements + jobs outbox. Idempotent sur (eventId, email). */
  register(
    reg: NewRegistration,
    consents: Omit<ConsentRecord, "id" | "registrationId" | "createdAt">[],
    jobsFor: (registrationId: string) => NewJob[],
  ): Promise<RegisterResult>;
  getRegistration(id: string): Promise<Registration | null>;
  listRegistrations(eventId: string): Promise<Registration[]>;
  enqueueJobs(jobs: NewJob[]): Promise<number>;
  /** Réserve les jobs dus. Les jobs bloqués en « sending » passent en needs_review. */
  claimDueJobs(now: Date, limit: number, lockMs: number): Promise<OutboxJob[]>;
  updateJob(id: string, patch: Partial<Pick<OutboxJob, "status" | "attempts" | "lastError" | "lockedUntil" | "runAt">>): Promise<void>;
  listJobs(eventId?: string): Promise<OutboxJob[]>;
  incrementCounter(eventId: string, name: string, day: string): Promise<void>;
  getCounters(eventId: string): Promise<Record<string, number>>;
  setAttendance(eventId: string, attendedEmails: Set<string>): Promise<{ matched: number }>;
  /** Supprime inscriptions, consentements et jobs d'un événement (politique de conservation). */
  purgeEvent(eventId: string): Promise<number>;
  healthCheck(): Promise<void>;
}
