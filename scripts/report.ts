/**
 * Indicateurs d'un webinaire, avec dénominateurs explicites et données manquantes signalées.
 * Usage : npm run report -- <slug>
 * Aucune donnée personnelle n'est affichée.
 */
import { allEventsForChecks } from "@/config";
import { getStore } from "@/server/store";

const pct = (num: number, den: number | null) => (den && den > 0 ? `${((100 * num) / den).toFixed(1)} %` : "non calculable");

(async () => {
  const slug = process.argv[2];
  const event = allEventsForChecks().find((e) => e.slug === slug);
  if (!event) {
    console.error(`Webinaire inconnu. Slugs disponibles : ${allEventsForChecks().map((e) => e.slug).join(", ")}`);
    process.exit(1);
  }
  const store = getStore();
  const regs = await store.listRegistrations(event.id);
  const c = await store.getCounters(event.id);
  const jobs = await store.listJobs(event.id);
  const views = c.optin_view ?? 0;
  const attendanceKnown = regs.some((r) => r.attended !== null);
  const attended = regs.filter((r) => r.attended === true).length;
  const bySource: Record<string, number> = {};
  for (const r of regs) {
    const k = r.utm?.utm_source ?? "(direct / non renseigné)";
    bySource[k] = (bySource[k] ?? 0) + 1;
  }
  const rows: [string, string, string][] = [
    ["Inscriptions uniques", String(regs.length), "1 par (webinaire, e-mail normalisé)"],
    ["Tentatives en doublon", String(c.registration_duplicate ?? 0), "réinscriptions d'un e-mail déjà inscrit"],
    ["Soumissions rejetées (anti-robot)", String(c.registration_rejected ?? 0), "champ piège / jeton invalide / trop rapide"],
    ["Vues page opt-in", views ? String(views) : "donnée manquante", "compteur agrégé, sans dédoublonnage de visiteurs (pages vues, robots inclus)"],
    ["Taux d'inscription", pct(regs.length, views), "inscriptions uniques ÷ vues opt-in (sous-estimé si rechargements)"],
    ["Opt-in marketing", pct(regs.filter((r) => r.marketingOptIn).length, regs.length), "÷ inscriptions uniques"],
    ["Présence", attendanceKnown ? `${attended} (${pct(attended, regs.length)})` : "donnée manquante", "import du rapport de présence Teams ÷ inscriptions uniques"],
    ["Clics agenda", String((c.calendar_click_ics ?? 0) + (c.calendar_click_google ?? 0) + (c.calendar_click_outlook ?? 0)), "ics + Google + Outlook (clics, pas ajouts confirmés)"],
    ["Vues page replay (accès accordé)", String(c.replay_view ?? 0), "pages vues ; lancements vidéo : " + (c.replay_play ?? 0)],
    ["Clics rendez-vous", String(c.booking_click ?? 0), "clics sur le lien de RDV"],
    ["RDV attribuables", "donnée manquante", "nécessite l'export de l'outil de prise de RDV (non connecté)"],
    ["E-mails envoyés", String(jobs.filter((j) => j.type.startsWith("email.") && j.status === "sent").length), "confirmation + rappels + replay"],
    ["Jobs à vérifier (needs_review / failed)", String(jobs.filter((j) => j.status === "needs_review" || j.status === "failed").length), "à contrôler dans Brevo avant relance"],
  ];
  console.log(`\n${event.title}\n${"-".repeat(60)}`);
  for (const [k, v, d] of rows) console.log(`${k.padEnd(38)} ${v.padEnd(22)} ${d}`);
  console.log("\nInscriptions par source (UTM) :", bySource);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
