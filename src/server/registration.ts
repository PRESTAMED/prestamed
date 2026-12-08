import type { WebinarEvent } from "@/config/types";
import { site } from "@/config/site";
import { eventEnd } from "@/lib/datetime";
import { intEnv } from "@/lib/env";
import { RateLimiter } from "@/lib/rate-limit";
import { checkFormToken } from "@/lib/signing";
import { registrationSchema, sanitizeUtm, toFieldErrors, type FieldErrors } from "@/lib/validation";
import { recordMetric } from "./metrics";
import { jobsForNewRegistration } from "./outbox";
import { getStore } from "./store";

export type RegistrationOutcome =
  | { ok: true; status: "created" | "existing"; registrationId: string; firstName: string }
  | { ok: false; code: "validation"; message: string; fieldErrors: FieldErrors }
  | { ok: false; code: "closed" | "spam" | "too_fast" | "rate_limited" | "unavailable"; message: string; retryAfterSec?: number };

const ipLimiter = new RateLimiter(intEnv("RATE_LIMIT_MAX", 5), 10 * 60_000);
const emailLimiter = new RateLimiter(5, 60 * 60_000);

export const MESSAGES = {
  closed: "Les inscriptions à ce webinaire sont closes.",
  spam: "Votre inscription n'a pas pu être validée. Merci de réessayer.",
  too_fast: "Merci de vérifier vos informations, puis de valider à nouveau le formulaire.",
  rate_limited: "Trop de tentatives en peu de temps. Merci de réessayer dans quelques minutes.",
  unavailable:
    "Votre inscription n'a pas pu être enregistrée suite à un incident technique. Aucune donnée n'a été conservée : merci de réessayer dans quelques instants.",
  validation: "Le formulaire contient des erreurs. Merci de les corriger.",
} as const;

export interface RegistrationRequest {
  fields: Record<string, unknown>;
  ip: string;
  now?: Date;
}

export async function registerForEvent(event: WebinarEvent, req: RegistrationRequest): Promise<RegistrationOutcome> {
  const now = req.now ?? new Date();
  const end = eventEnd(event);
  if (!event.registration.open || (end && now > end)) return { ok: false, code: "closed", message: MESSAGES.closed };

  // Anti-robot 1 : champ piège invisible.
  if (typeof req.fields.website === "string" && req.fields.website.trim() !== "") {
    await recordMetric(event.id, "registration_rejected");
    return { ok: false, code: "spam", message: MESSAGES.spam };
  }
  // Anti-robot 2 : jeton signé d'affichage + délai minimal de remplissage.
  const tokenCheck = checkFormToken(
    typeof req.fields.formToken === "string" ? req.fields.formToken : undefined,
    event.slug,
    intEnv("FORM_MIN_FILL_MS", 2500),
    now.getTime(),
  );
  if (!tokenCheck.ok) {
    await recordMetric(event.id, "registration_rejected");
    return tokenCheck.reason === "too_fast"
      ? { ok: false, code: "too_fast", message: MESSAGES.too_fast }
      : { ok: false, code: "spam", message: MESSAGES.spam };
  }
  // Anti-abus : limitation par IP (l'IP n'est ni stockée ni journalisée).
  const ipCheck = ipLimiter.check(`${event.id}:${req.ip}`, now.getTime());
  if (!ipCheck.allowed) return { ok: false, code: "rate_limited", message: MESSAGES.rate_limited, retryAfterSec: ipCheck.retryAfterSec };

  const parsed = registrationSchema({ requireProfessionalEmail: event.registration.requireProfessionalEmail }).safeParse(req.fields);
  if (!parsed.success) {
    return { ok: false, code: "validation", message: MESSAGES.validation, fieldErrors: toFieldErrors(parsed.error) };
  }
  const input = parsed.data;

  const emailCheck = emailLimiter.check(`${event.id}:${input.email}`, now.getTime());
  if (!emailCheck.allowed) return { ok: false, code: "rate_limited", message: MESSAGES.rate_limited, retryAfterSec: emailCheck.retryAfterSec };

  const utm = event.registration.storeUtm ? sanitizeUtm(req.fields) : {};

  try {
    const result = await getStore().register(
      {
        eventId: event.id,
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        company: input.company,
        jobFunction: input.jobFunction,
        marketingOptIn: input.marketingOptIn,
        utm: Object.keys(utm).length ? utm : null,
      },
      [
        // Information sur le traitement affichée et acceptée par la soumission (preuve de la version affichée).
        { kind: "privacy_notice", granted: true, version: site.privacyNotice.version },
        { kind: "marketing", granted: input.marketingOptIn, version: site.marketingConsent.version },
      ],
      (id) => jobsForNewRegistration(event, id, now),
    );
    await recordMetric(event.id, result.created ? "registration_created" : "registration_duplicate");
    return { ok: true, status: result.created ? "created" : "existing", registrationId: result.registration.id, firstName: result.registration.firstName };
  } catch (e) {
    console.error("[registration] échec d'enregistrement", (e as Error).message);
    return { ok: false, code: "unavailable", message: MESSAGES.unavailable };
  }
}
