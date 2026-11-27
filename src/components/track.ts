"use client";

/**
 * Envoi d'un événement de mesure agrégé. Aucune donnée personnelle n'est transmise :
 * uniquement le slug du webinaire et le nom de l'événement (liste fermée côté serveur).
 */
export function track(slug: string, name: string) {
  try {
    const body = JSON.stringify({ slug, name });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/mesure", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/mesure", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    }
  } catch {
    /* la mesure ne doit jamais gêner le parcours */
  }
}
