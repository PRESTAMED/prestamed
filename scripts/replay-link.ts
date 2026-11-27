/**
 * Génère un lien replay signé et temporaire (accès réservé aux inscrits).
 * Usage : npm run replay:link -- <slug> [jours=30]
 */
import { allEventsForChecks } from "@/config";
import { replayLinkForEmail } from "@/server/links";

const [slug, days] = process.argv.slice(2);
const event = allEventsForChecks().find((e) => e.slug === slug);
if (!event) {
  console.error("Webinaire inconnu.");
  process.exit(1);
}
console.log(replayLinkForEmail(event, Number(days) || 30));
