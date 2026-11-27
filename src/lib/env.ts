import { randomBytes } from "node:crypto";

export type AppEnv = "development" | "preview" | "production";

export function appEnv(): AppEnv {
  const v = process.env.APP_ENV;
  if (v === "production" || v === "preview" || v === "development") return v;
  return process.env.NODE_ENV === "production" ? "preview" : "development";
}

export function baseUrl(): string {
  return (process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
}

let ephemeralSecret: string | null = null;

/** Secret HMAC. En production, son absence est une erreur bloquante. */
export function signingSecret(): string {
  const s = process.env.APP_SIGNING_SECRET;
  if (s && s.length >= 32) return s;
  if (appEnv() === "production") {
    throw new Error("APP_SIGNING_SECRET manquant ou trop court (>= 32 caractères requis).");
  }
  if (!ephemeralSecret) {
    ephemeralSecret = randomBytes(32).toString("hex");
    console.warn("[env] APP_SIGNING_SECRET absent : secret éphémère généré (développement uniquement).");
  }
  return ephemeralSecret;
}

export function intEnv(name: string, fallback: number): number {
  const v = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

export function emailSendingEnabled(): boolean {
  return process.env.BREVO_MODE === "live" && process.env.EMAIL_SENDING_ENABLED === "true";
}
