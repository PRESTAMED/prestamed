import { createHmac, timingSafeEqual } from "node:crypto";
import { signingSecret } from "./env";

/**
 * Jetons signés HMAC-SHA256 à séparation de domaine.
 * Format : base64url(payload) + "." + base64url(signature)
 * Le payload ne contient jamais d'e-mail ni de donnée nominative.
 */
type Purpose = "registration-cookie" | "form-token" | "replay-link";

function sign(purpose: Purpose, payload: string): string {
  return createHmac("sha256", signingSecret()).update(`${purpose}\n${payload}`).digest("base64url");
}

export function createToken(purpose: Purpose, data: Record<string, string | number>): string {
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${sign(purpose, payload)}`;
}

export function verifyToken<T extends Record<string, unknown>>(purpose: Purpose, token: string | undefined | null, now = Date.now()): T | null {
  if (!token || typeof token !== "string" || token.length > 2048) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(purpose, payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T & { exp?: number };
    if (typeof data.exp === "number" && now > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

/** Jeton de formulaire : horodatage d'affichage, pour rejeter les soumissions trop rapides (robots). */
export function createFormToken(slug: string, now = Date.now()): string {
  return createToken("form-token", { s: slug, iat: now, exp: now + 24 * 3600 * 1000 });
}

export function checkFormToken(token: string | undefined, slug: string, minFillMs: number, now = Date.now()):
  | { ok: true }
  | { ok: false; reason: "invalid" | "too_fast" } {
  const data = verifyToken<{ s: string; iat: number }>("form-token", token, now);
  if (!data || data.s !== slug || typeof data.iat !== "number") return { ok: false, reason: "invalid" };
  if (now - data.iat < minFillMs) return { ok: false, reason: "too_fast" };
  return { ok: true };
}

/** Lien replay temporaire, générique par webinaire (aucun identifiant personnel). */
export function createReplayToken(slug: string, ttlDays: number, now = Date.now()): string {
  return createToken("replay-link", { s: slug, exp: now + ttlDays * 24 * 3600 * 1000 });
}

export function checkReplayToken(token: string | undefined, slug: string): boolean {
  const data = verifyToken<{ s: string }>("replay-link", token);
  return !!data && data.s === slug;
}
