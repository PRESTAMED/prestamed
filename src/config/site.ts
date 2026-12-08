/**
 * Informations transverses du site (mentions légales, confidentialité, contact).
 * Toutes les valeurs marquées [À COMPLÉTER] doivent être fournies et validées
 * par Prestamed (direction / DPO) avant mise en production.
 */
export const site = {
  brandName: "Prestamed",
  /** Logo officiel repris de prestamed.fr (fichier PNG du site, recadré). Demander une version SVG pour les écrans haute densité. */
  logo: { src: "/brand/logo-prestamed.png", alt: "Prestamed – Santé, Sérénité, Conformité", width: 245, height: 59 },
  /** Contact public : prise de rendez-vous Calendly (aucun numéro de téléphone affiché, choix Prestamed). */
  contactBooking: { href: "https://calendly.com/daniel-wantz-prestamed/30min", label: "Réservez un échange de 30 min" },
  websiteUrl: "https://www.prestamed.fr/",
  legal: {
    publisher: "[À COMPLÉTER – Raison sociale, forme juridique, capital, siège, RCS/SIREN]",
    publicationDirector: "[À COMPLÉTER – Directeur de la publication]",
    host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
    hostNote: "Fonctions serveur configurées en région Paris (cdg1), sous réserve de validation DSI.",
    contactEmail: "[À COMPLÉTER – adresse de contact générique]",
    privacyPolicyUrl: null as string | null,
    dpoContact: "[À COMPLÉTER – contact DPO / délégué à la protection des données]",
  },
  privacyNotice: {
    /** Incrémenter à chaque modification du texte : la version est stockée avec le consentement. */
    version: "2026-11-v0-provisoire",
    text:
      "Vos données (prénom, nom, e-mail professionnel, entreprise, fonction) sont traitées par Prestamed " +
      "pour gérer votre inscription à ce webinaire : confirmation, rappels, envoi du lien de connexion et, " +
      "le cas échéant, du replay. Elles ne sont pas transmises à des tiers autres que nos sous-traitants " +
      "techniques (hébergement, envoi d'e-mails) et sont supprimées au plus tard [À COMPLÉTER – durée] après l'événement. " +
      "Vous pouvez exercer vos droits d'accès, de rectification, d'opposition et d'effacement auprès de [À COMPLÉTER – contact DPO].",
  },
  marketingConsent: {
    version: "2026-11-v0-provisoire",
    label:
      "J'accepte de recevoir des informations de Prestamed sur ses services et ses prochains webinaires. " +
      "Je peux me désinscrire à tout moment.",
  },
};

export const PLACEHOLDER_PREFIX = "[À COMPLÉTER";
