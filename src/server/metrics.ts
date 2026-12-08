import { getStore } from "./store";

/**
 * Mesure d'audience par compteurs agrégés : (événement, métrique, jour) → nombre.
 * Aucun cookie, aucune IP, aucun identifiant n'est stocké (configuration visant
 * l'exemption de consentement de la CNIL — à valider par le DPO).
 */
export const CLIENT_METRICS = [
  "optin_view",
  "confirmation_view",
  "calendar_click_ics",
  "calendar_click_google",
  "calendar_click_outlook",
  "booking_click",
  "replay_view",
  "replay_play",
  "resource_click",
  "share_copy",
  "share_email",
] as const;

export const SERVER_METRICS = ["registration_created", "registration_duplicate", "registration_rejected"] as const;

export type MetricName = (typeof CLIENT_METRICS)[number] | (typeof SERVER_METRICS)[number];

export function parisDay(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export async function recordMetric(eventId: string, name: MetricName): Promise<void> {
  if (process.env.ANALYTICS_MODE === "off") return;
  try {
    await getStore().incrementCounter(eventId, name, parisDay());
  } catch (e) {
    // La mesure ne doit jamais bloquer le parcours utilisateur.
    console.warn("[metrics] échec d'enregistrement", name, (e as Error).message);
  }
}
