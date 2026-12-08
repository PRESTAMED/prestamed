/**
 * Modèle de configuration d'un webinaire Prestamed.
 *
 * Règle de publication : toute chaîne commençant par "[À COMPLÉTER" est un
 * placeholder. Un événement contenant un placeholder, ou dont
 * `publication.validated` est faux, n'est jamais servi en production
 * (voir src/lib/publication.ts).
 */

export type ISODateTime = string; // ex. "2027-01-21T11:00:00+01:00"

export interface Speaker {
  name: string;
  role: string;
  bio: string;
  /** Chemin d'une photo autorisée dans /public, ou null. */
  photo: string | null;
  /** La biographie et la photo ont été validées par la personne concernée. */
  validated: boolean;
}

export interface AgendaItem {
  /** Durée indicative en minutes, ou null si non arrêtée. */
  minutes: number | null;
  title: string;
  description?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

/** Preuve sociale : uniquement si autorisée par écrit (client cité, chiffre sourcé…). */
export interface Proof {
  kind: "quote" | "figure" | "logo";
  text: string;
  source: string;
  authorizationRef: string;
}

export interface ReplayChapter {
  /** Position en secondes dans la vidéo. */
  at: number;
  title: string;
}

export interface Resource {
  title: string;
  description?: string;
  /** Chemin dans /public (ex. /ressources/guide.pdf) ou URL https approuvée. */
  href: string;
  format: string; // "PDF", "XLSX"…
}

export type VideoProvider = "vimeo" | "youtube-nocookie";

export interface ReplayConfig {
  status: "pending" | "available" | "withdrawn";
  provider: VideoProvider | null;
  /** URL d'intégration (embed) de l'hébergeur approuvé. */
  embedUrl: string | null;
  /** public : accès libre validé ; registrants : inscrits (cookie) ou lien signé temporaire. */
  access: "public" | "registrants";
  /** Autoriser l'indexation par les moteurs (uniquement si accès public validé). */
  indexable: boolean;
  /** Autorisations de diffusion des intervenants et participants visibles obtenues. */
  diffusionAuthorized: boolean;
  /** Envoyer l'e-mail « replay disponible » aux inscrits (déclenché par le cron, une seule fois). */
  notifyRegistrants: boolean;
  durationMinutes: number | null;
  /** Fin de mise à disposition du replay (ISO 8601), à valider ; null = non communiquée. Aucune rareté fictive. */
  availableUntil?: string | null;
  summary: string[];
  chapters: ReplayChapter[];
  resources: Resource[];
}

export interface TeamsConfig {
  /**
   * link-by-email : Prestamed crée la réunion Teams et le lien est envoyé par e-mail (Brevo).
   * teams-registration : la réunion utilise l'inscription native Teams (webinaire Teams) ;
   *   le formulaire Prestamed redirige alors vers `registrationUrl` après enregistrement.
   */
  mode: "link-by-email" | "teams-registration";
  /** Nom de la variable d'environnement contenant le lien de réunion privé. */
  joinUrlEnvVar: string;
  registrationUrl: string | null;
}

export interface WebinarEvent {
  /** Identifiant stable (clé de déduplication, tags Brevo). Ne jamais le réutiliser. */
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  /** Bénéfice concret affiché dans le hero. */
  heroBenefit: string;
  schedule: {
    startsAt: ISODateTime | null;
    durationMinutes: number;
    timezone: "Europe/Paris";
    /** La date/heure a été validée et peut être publiée. */
    validated: boolean;
  };
  format: string; // ex. "En ligne, sur Microsoft Teams"
  audience: string;
  painPoints: { title: string; text: string }[];
  benefits: { title: string; text: string }[];
  agenda: AgendaItem[];
  speakers: Speaker[];
  proofs: Proof[];
  faq: FaqItem[];
  teams: TeamsConfig;
  booking: {
    /** Lien de prise de rendez-vous commercial validé (Calendly, Bookings…), ou null. */
    url: string | null;
    label: string;
  };
  /** Ressource facultative proposée sur la page de confirmation. */
  confirmationResource: Resource | null;
  replay: ReplayConfig;
  registration: {
    open: boolean;
    requireProfessionalEmail: boolean;
    storeUtm: boolean;
  };
  brevo: {
    /** Liste Brevo des inscrits à ce webinaire. */
    listId: number | null;
  };
  retention: {
    /** Suppression des inscriptions N jours après la fin du webinaire (à valider DPO). */
    deleteRegistrationsAfterDays: number;
  };
  publication: {
    /** Validation finale du contenu (titre, textes, intervenants, FAQ) par Prestamed. */
    validated: boolean;
    validatedBy: string | null;
    validatedAt: string | null;
  };
  /** Jeu de données de recette : jamais chargé en production. */
  testFixture?: boolean;
}
