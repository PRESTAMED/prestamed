import type { WebinarEvent } from "@/config/types";
import { PLACEHOLDER_PREFIX } from "@/config/site";

export function isPlaceholder(value: unknown): boolean {
  return typeof value === "string" && value.trim().startsWith(PLACEHOLDER_PREFIX);
}

/** Liste les chemins de tous les placeholders restants dans un objet. */
export function findPlaceholders(value: unknown, path = ""): string[] {
  if (typeof value === "string") {
    return value.includes(PLACEHOLDER_PREFIX) ? [path || "(racine)"] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => findPlaceholders(v, `${path}[${i}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => findPlaceholders(v, path ? `${path}.${k}` : k));
  }
  return [];
}

export interface PublicationCheck {
  ok: boolean;
  reasons: string[];
}

/** Un événement n'est publiable que si tout est validé et sans placeholder. */
export function isPublishable(event: WebinarEvent): PublicationCheck {
  const reasons: string[] = [];
  if (!event.publication.validated) reasons.push("Contenu non validé (publication.validated = false)");
  if (!event.schedule.validated) reasons.push("Date/heure non validée (schedule.validated = false)");
  if (!event.schedule.startsAt) reasons.push("Date/heure manquante");
  if (event.speakers.some((s) => !s.validated)) reasons.push("Intervenant(s) non validé(s)");
  if (event.speakers.length === 0) reasons.push("Aucun intervenant");
  const ph = findPlaceholders(event);
  if (ph.length) reasons.push(`Placeholders restants : ${ph.join(", ")}`);
  if (event.replay.status === "available" && !event.replay.diffusionAuthorized)
    reasons.push("Replay publié sans autorisation de diffusion");
  if (event.replay.indexable && event.replay.access !== "public")
    reasons.push("Replay indexable alors que l'accès est réservé");
  return { ok: reasons.length === 0, reasons };
}
