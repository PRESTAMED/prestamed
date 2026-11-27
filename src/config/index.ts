import type { WebinarEvent } from "./types";
import { suiviVisitesMultisite } from "./events/suivi-visites-multisite";
import { recetteReplay } from "./events/recette-replay";
import { appEnv } from "@/lib/env";
import { isPublishable } from "@/lib/publication";

/** Registre des webinaires. Ajouter un fichier dans ./events puis l'inscrire ici. */
const ALL_EVENTS: WebinarEvent[] = [suiviVisitesMultisite, recetteReplay];

/** Événements visibles dans l'environnement courant. */
export function listEvents(): WebinarEvent[] {
  const env = appEnv();
  return ALL_EVENTS.filter((e) => {
    if (env === "production") return !e.testFixture && isPublishable(e).ok;
    return true;
  });
}

export function getEvent(slug: string): WebinarEvent | null {
  return listEvents().find((e) => e.slug === slug) ?? null;
}

export function getEventById(id: string): WebinarEvent | null {
  return ALL_EVENTS.find((e) => e.id === id) ?? null;
}

export function allEventsForChecks(): WebinarEvent[] {
  return ALL_EVENTS;
}
