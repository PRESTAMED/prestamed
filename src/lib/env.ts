import { createHash, randomBytes } from "node:crypto";

export type AppEnv = "development" | "preview" | "production";

export function appEnv(): AppEnv {
  const v = process.env.APP_ENV;
  if (v === "production" || v === "preview" || v === "development") return v;
  return process.env.NODE_ENV === "production" ? "preview" : "development";
}

export function baseUrl(): string {
  // Sur un déploiement de production Vercel, l'URL stable du projet (et non l'URL propre au déploiement).
  const vercel =
    (process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : undefined) ||
    process.env.VERCEL_BRANCH_URL ||
    process.env.VERCEL_URL;
  return (process.env.APP_BASE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}

// Partagé via globalThis : Next charge ce module dans plusieurs bundles (pages, routes API) d'un même processus.
const g = globalThis as typeof globalThis & { __pmEphemeralSecret?: string };

/** Secret HMAC. En production, son absence est une erreur bloquante. */
export function signingSecret(): string {
  const s = process.env.APP_SIGNING_SECRET;
  if (s && s.length >= 32) return s;
  if (appEnv() === "production") {
    throw new Error("APP_SIGNING_SECRET manquant ou trop court (>= 32 caractères requis).");
  }
  // Préversion de démonstration (données fictives) : secret stable entre instances, dérivé du projet Vercel.
  // Prévisible, donc INTERDIT dès qu'il y a de vraies données : définir APP_SIGNING_SECRET et retirer ALLOW_DEMO_SECRET.
  if (appEnv() === "preview" && process.env.ALLOW_DEMO_SECRET === "true") {
    const seed = process.env.VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "local";
    return createHash("sha256").update(`prestamed-demo-secret|${seed}`).digest("hex");
  }
  if (!g.__pmEphemeralSecret) {
    g.__pmEphemeralSecret = randomBytes(32).toString("hex");
    console.warn("[env] APP_SIGNING_SECRET absent : secret éphémère généré (développement uniquement).");
  }
  return g.__pmEphemeralSecret;
}

export function intEnv(name: string, fallback: number): number {
  const v = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

export function emailSendingEnabled(): boolean {
  return process.env.BREVO_MODE === "live" && process.env.EMAIL_SENDING_ENABLED === "true";
}
