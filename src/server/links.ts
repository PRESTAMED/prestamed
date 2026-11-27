import type { WebinarEvent } from "@/config/types";
import { baseUrl } from "@/lib/env";
import { createReplayToken } from "@/lib/signing";

export const eventPath = (e: WebinarEvent) => `/webinaire/${e.slug}`;
export const confirmationPath = (e: WebinarEvent) => `/webinaire/${e.slug}/confirmation`;
export const replayPath = (e: WebinarEvent) => `/webinaire/${e.slug}/replay`;
export const icsPath = (e: WebinarEvent) => `/api/webinaires/${e.slug}/calendrier`;

export const absolute = (p: string) => `${baseUrl()}${p}`;

/** Lien replay à insérer dans l'e-mail : signé et temporaire si l'accès est réservé. */
export function replayLinkForEmail(e: WebinarEvent, ttlDays = 30): string {
  if (e.replay.access === "public") return absolute(replayPath(e));
  return absolute(`${replayPath(e)}?acces=${encodeURIComponent(createReplayToken(e.slug, ttlDays))}`);
}

/** Lien Teams privé : lu uniquement côté serveur, jamais rendu dans une page. */
export function teamsJoinUrl(e: WebinarEvent): string | null {
  const v = process.env[e.teams.joinUrlEnvVar];
  return v && /^https:\/\/teams\.microsoft\.com\//.test(v) ? v : null;
}
