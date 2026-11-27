/** Hébergeurs vidéo approuvés (à valider DSI). Toute autre URL est ignorée. */
const ALLOWED_EMBED_HOSTS = new Set(["player.vimeo.com", "www.youtube-nocookie.com"]);

export function safeEmbedUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ALLOWED_EMBED_HOSTS.has(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}
