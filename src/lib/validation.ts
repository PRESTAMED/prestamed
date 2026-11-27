import { z } from "zod";

export const FUNCTION_OPTIONS = [
  "Direction des ressources humaines",
  "Responsable ressources humaines",
  "Responsable administration du personnel",
  "Direction générale",
  "Responsable QHSE / prévention",
  "Autre fonction",
] as const;

/** Domaines de messagerie grand public refusés lorsque l'e-mail professionnel est exigé. */
export const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.fr", "hotmail.com", "hotmail.fr", "outlook.com",
  "outlook.fr", "live.com", "live.fr", "msn.com", "icloud.com", "me.com", "aol.com", "orange.fr",
  "wanadoo.fr", "free.fr", "sfr.fr", "laposte.net", "gmx.fr", "gmx.com", "proton.me", "protonmail.com",
  "bbox.fr", "neuf.fr", "numericable.fr", "yandex.com", "mail.com",
]);

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

const NAME_RE = /^[\p{L}][\p{L}\p{M}' .-]*$/u;
// Caractères de contrôle et chevrons interdits dans les champs texte libres.
const SAFE_TEXT_RE = /^[^<>\u0000-\u001f\u007f]*$/u;

const name = (label: string) =>
  z
    .string({ error: `Le champ « ${label} » est obligatoire.` })
    .trim()
    .min(1, `Le champ « ${label} » est obligatoire.`)
    .max(80, `Le champ « ${label} » ne doit pas dépasser 80 caractères.`)
    .regex(NAME_RE, `Le champ « ${label} » contient des caractères non autorisés.`);

export function registrationSchema(opts: { requireProfessionalEmail: boolean }) {
  return z.object({
    firstName: name("Prénom"),
    lastName: name("Nom"),
    email: z
      .string({ error: "L'adresse e-mail professionnelle est obligatoire." })
      .trim()
      .min(1, "L'adresse e-mail professionnelle est obligatoire.")
      .max(254, "L'adresse e-mail est trop longue.")
      .email("Merci de saisir une adresse e-mail valide, par exemple prenom.nom@entreprise.fr.")
      .transform((v) => v.toLowerCase())
      .refine(
        (v) => !opts.requireProfessionalEmail || !FREE_EMAIL_DOMAINS.has(v.split("@")[1] ?? ""),
        "Merci d'indiquer votre adresse e-mail professionnelle.",
      ),
    company: z
      .string({ error: "Le champ « Entreprise » est obligatoire." })
      .trim()
      .min(1, "Le champ « Entreprise » est obligatoire.")
      .max(120, "Le champ « Entreprise » ne doit pas dépasser 120 caractères.")
      .regex(SAFE_TEXT_RE, "Le champ « Entreprise » contient des caractères non autorisés."),
    jobFunction: z
      .union([z.enum(FUNCTION_OPTIONS), z.literal("")])
      .optional()
      .transform((v) => (v ? v : null)),
    marketingOptIn: z
      .union([z.boolean(), z.literal("on"), z.literal("true"), z.literal("")])
      .optional()
      .transform((v) => v === true || v === "on" || v === "true"),
  });
}

export type RegistrationInput = z.output<ReturnType<typeof registrationSchema>>;

export function sanitizeUtm(raw: Record<string, unknown>): Utm {
  const out: Utm = {};
  for (const key of UTM_KEYS) {
    const v = raw[key];
    if (typeof v === "string") {
      const clean = v.trim().slice(0, 100).replace(/[^\p{L}\p{N} _.\-+/]/gu, "");
      // On n'enregistre jamais une valeur qui ressemble à une adresse e-mail.
      if (clean && !/@/.test(v)) out[key] = clean;
    }
  }
  return out;
}

export type FieldErrors = Partial<Record<"firstName" | "lastName" | "email" | "company" | "jobFunction", string>>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof FieldErrors;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
