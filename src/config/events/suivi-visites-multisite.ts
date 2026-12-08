import type { WebinarEvent } from "../types";

/**
 * Webinaire exemple — CONTENU PROVISOIRE, À VALIDER PAR PRESTAMED.
 * La date est fictive (recette locale) : `schedule.validated` est faux.
 * Aucun témoignage, chiffre, label ni promesse réglementaire n'est publié.
 */
export const suiviVisitesMultisite: WebinarEvent = {
  id: "wbn-2027-01-suivi-visites-multisite",
  slug: "simplifier-suivi-visites-medicales-multisite",
  title: "Comment simplifier le suivi des visites médicales dans une entreprise multisite ?",
  subtitle:
    "Organisation, coordination avec plusieurs SPSTI, relances et traçabilité : une méthode concrète pour les équipes RH.",
  heroBenefit:
    "Repartez avec une méthode pour savoir qui doit passer quelle visite, sur quel site, et comment l'organiser sans multiplier les échanges.",
  schedule: {
    startsAt: "2027-01-21T11:00:00+01:00",
    durationMinutes: 45,
    timezone: "Europe/Paris",
    validated: false,
  },
  format: "En ligne, sur Microsoft Teams",
  audience:
    "DRH, RRH, responsables de l'administration du personnel et décideurs d'organisations multisites.",
  painPoints: [
    {
      title: "Plusieurs SPSTI, plusieurs façons de faire",
      text: "Chaque service de prévention et de santé au travail a ses interlocuteurs, ses délais et ses modalités de convocation.",
    },
    {
      title: "Une vision éclatée par site",
      text: "Les informations sur les visites à prévoir sont dispersées entre sites, tableurs et boîtes mail.",
    },
    {
      title: "Des relances chronophages",
      text: "Convocations, confirmations, absences, reports : le suivi mobilise du temps RH sur des tâches à faible valeur ajoutée.",
    },
    {
      title: "Une traçabilité à démontrer",
      text: "En cas de question, il faut pouvoir retrouver rapidement ce qui a été demandé, planifié et réalisé.",
    },
  ],
  benefits: [
    {
      title: "Cartographier vos obligations de suivi",
      text: "Identifier les types de visites concernés et les informations à centraliser, site par site.",
    },
    {
      title: "Coordonner plusieurs SPSTI",
      text: "Mettre en place un circuit d'échange clair avec chaque service, sans multiplier les interlocuteurs internes.",
    },
    {
      title: "Fiabiliser la traçabilité",
      text: "Structurer l'historique des demandes, convocations et relances pour gagner en visibilité.",
    },
  ],
  agenda: [
    { minutes: 5, title: "Introduction et enjeux du suivi multisite" },
    { minutes: 15, title: "Panorama des visites à organiser et points de vigilance" },
    { minutes: 15, title: "Méthode de coordination multi-SPSTI : organisation type" },
    { minutes: 10, title: "Questions / réponses" },
  ],
  speakers: [
    {
      name: "[À COMPLÉTER – Prénom Nom de l'intervenant]",
      role: "[À COMPLÉTER – Fonction chez Prestamed]",
      bio: "[À COMPLÉTER – Biographie validée par l'intervenant (3 à 4 lignes)]",
      photo: null,
      validated: false,
    },
  ],
  proofs: [],
  faq: [
    {
      question: "Le webinaire est-il gratuit ?",
      answer: "[À COMPLÉTER – Confirmer la gratuité et les conditions de participation]",
    },
    {
      question: "Comment rejoindre la session ?",
      answer:
        "Le lien de connexion Microsoft Teams vous est envoyé par e-mail après votre inscription, puis rappelé la veille et une heure avant le début.",
    },
    {
      question: "Le webinaire sera-t-il enregistré ?",
      answer:
        "[À COMPLÉTER – Préciser si un replay sera proposé, à qui et pendant combien de temps]",
    },
    {
      question: "Pourrai-je poser des questions sur ma situation ?",
      answer:
        "Un temps de questions / réponses est prévu. Merci de ne partager aucune information nominative ou de santé concernant vos salariés pendant la session.",
    },
  ],
  teams: {
    mode: "link-by-email",
    joinUrlEnvVar: "TEAMS_URL_SUIVI_VISITES_MULTISITE",
    registrationUrl: null,
  },
  booking: {
    // Calendly Prestamed : « Échange découverte – Visites médicales multisite » (30 min, Teams ou téléphone).
    url: "https://calendly.com/daniel-wantz-prestamed/30min",
    label: "Réserver un échange de 30 min",
  },
  confirmationResource: null,
  replay: {
    status: "pending",
    provider: null,
    embedUrl: null,
    access: "registrants",
    indexable: false,
    diffusionAuthorized: false,
    notifyRegistrants: false,
    durationMinutes: null,
    summary: [],
    chapters: [],
    resources: [],
  },
  registration: {
    open: true,
    requireProfessionalEmail: true,
    storeUtm: true,
  },
  brevo: { listId: null },
  retention: { deleteRegistrationsAfterDays: 365 },
  publication: { validated: false, validatedBy: null, validatedAt: null },
};
