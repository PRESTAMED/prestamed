/**
 * Import de la présence à partir d'un export CSV du rapport de présence Teams.
 * Usage : npm run attendance -- <slug> <fichier.csv>
 * Seule une colonne contenant des adresses e-mail est exploitée ; le fichier n'est pas conservé.
 * Seuls des totaux sont affichés.
 */
import { readFileSync } from "node:fs";
import { allEventsForChecks } from "@/config";
import { getStore } from "@/server/store";

(async () => {
  const [slug, file] = process.argv.slice(2);
  const event = allEventsForChecks().find((e) => e.slug === slug);
  if (!event || !file) {
    console.error("Usage : npm run attendance -- <slug> <fichier.csv>");
    process.exit(1);
  }
  const emails = new Set(
    (readFileSync(file, "utf8").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []).map((e) => e.toLowerCase()),
  );
  const { matched } = await getStore().setAttendance(event.id, emails);
  console.log(`Adresses lues : ${emails.size} — inscrits présents : ${matched}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
