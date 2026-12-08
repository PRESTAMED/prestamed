import { cookies } from "next/headers";
import type { WebinarEvent } from "@/config/types";
import { appEnv } from "@/lib/env";
import { createToken, verifyToken } from "@/lib/signing";
import { getStore } from "./store";

/**
 * Preuve d'inscription : cookie httpOnly signé (HMAC) contenant l'identifiant opaque de l'inscription
 * et le prénom saisi (pour personnaliser la page de remerciement).
 * Jamais d'e-mail ni d'identifiant dans l'URL. Portée limitée aux pages du webinaire.
 * Le cookie n'est émis qu'après un enregistrement réussi.
 */
const MAX_AGE_DAYS = 120;

export interface ConfirmedRegistration {
  id: string;
  firstName: string | null;
  /** "store" : relue en base ; "cookie" : preuve signée seule (préversion avec stockage fichier). */
  source: "store" | "cookie";
}

export const registrationCookieName = (e: WebinarEvent) => `pm_wbn_${e.id.replace(/[^a-z0-9]/gi, "_")}`;

export function registrationCookie(e: WebinarEvent, registrationId: string, firstName?: string) {
  const payload: Record<string, string | number> = {
    r: registrationId,
    e: e.id,
    exp: Date.now() + MAX_AGE_DAYS * 24 * 3600 * 1000,
  };
  if (firstName) payload.p = firstName.slice(0, 60);
  const value = createToken("registration-cookie", payload);
  return {
    name: registrationCookieName(e),
    value,
    options: {
      httpOnly: true,
      secure: appEnv() !== "development",
      sameSite: "lax" as const,
      path: `/webinaire/${e.slug}`,
      maxAge: MAX_AGE_DAYS * 24 * 3600,
    },
  };
}

/**
 * Le stockage fichier n'est pas partagé entre les instances serverless de Vercel : en préversion,
 * la fonction qui affiche la confirmation ne voit pas forcément le fichier écrit par celle qui a
 * enregistré l'inscription. Dans ce cas seulement, la preuve signée suffit. En production
 * (Supabase obligatoire), l'inscription doit être relue en base.
 */
function cookieProofAccepted(): boolean {
  return appEnv() !== "production" && (process.env.STORAGE_DRIVER || "file") === "file";
}

/** Renvoie l'inscription prouvée par le cookie, sinon null. */
export async function currentRegistration(e: WebinarEvent): Promise<ConfirmedRegistration | null> {
  const jar = await cookies();
  const data = verifyToken<{ r: string; e: string; p?: string }>("registration-cookie", jar.get(registrationCookieName(e))?.value);
  if (!data || data.e !== e.id || typeof data.r !== "string") return null;
  const cookieFirstName = typeof data.p === "string" && data.p.trim() ? data.p.trim() : null;
  try {
    const reg = await getStore().getRegistration(data.r);
    if (reg && reg.eventId === e.id) return { id: reg.id, firstName: reg.firstName || cookieFirstName, source: "store" };
  } catch (err) {
    console.error("[session] lecture de l'inscription impossible", (err as Error).message);
  }
  return cookieProofAccepted() ? { id: data.r, firstName: cookieFirstName, source: "cookie" } : null;
}
