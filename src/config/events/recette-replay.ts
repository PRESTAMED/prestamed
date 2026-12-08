import type { WebinarEvent } from "../types";

/**
 * JEU DE RECETTE — jamais chargé en production (testFixture).
 * Sert à tester l'état « replay disponible », un événement passé et un accès public.
 * Aucune vidéo réelle : le lecteur affiche un emplacement de test.
 */
export const recetteReplay: WebinarEvent = {
  id: "wbn-recette-replay",
  slug: "recette-replay-disponible",
  title: "[RECETTE] Webinaire passé avec replay disponible",
  subtitle: "Événement fictif utilisé uniquement pour les tests automatisés.",
  heroBenefit: "Événement de test.",
  schedule: {
    startsAt: "2026-10-15T11:00:00+02:00",
    durationMinutes: 45,
    timezone: "Europe/Paris",
    validated: false,
  },
  format: "En ligne, sur Microsoft Teams",
  audience: "Équipe de recette.",
  painPoints: [],
  benefits: [],
  agenda: [{ minutes: 45, title: "Session de test" }],
  speakers: [],
  proofs: [],
  faq: [],
  teams: { mode: "link-by-email", joinUrlEnvVar: "TEAMS_URL_RECETTE", registrationUrl: null },
  booking: { url: "https://calendly.com/daniel-wantz-prestamed/30min", label: "Réserver un échange de 30 min" },
  confirmationResource: null,
  replay: {
    status: "available",
    provider: null,
    embedUrl: null,
    access: "public",
    indexable: false,
    diffusionAuthorized: true,
    notifyRegistrants: false,
    durationMinutes: 45,
    summary: ["Point de synthèse de test n° 1.", "Point de synthèse de test n° 2."],
    chapters: [
      { at: 0, title: "Chapitre de test – Introduction" },
      { at: 600, title: "Chapitre de test – Méthode" },
    ],
    resources: [
      { title: "Ressource de test", href: "/ressources/recette.txt", format: "TXT" },
    ],
  },
  registration: { open: false, requireProfessionalEmail: true, storeUtm: false },
  brevo: { listId: null },
  retention: { deleteRegistrationsAfterDays: 30 },
  publication: { validated: false, validatedBy: null, validatedAt: null },
  testFixture: true,
};
