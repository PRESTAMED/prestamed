import { cookies } from "next/headers";
import type { WebinarEvent } from "@/config/types";
import { appEnv } from "@/lib/env";
import { createToken, verifyToken } from "@/lib/signing";
import { getStore } from "./store";
import type { Registration } from "./store/types";

/**
 * Preuve d'inscription : cookie httpOnly signé contenant l'identifiant opaque de l'inscription.
 * Jamais d'e-mail ni d'identifiant dans l'URL. Portée limitée aux pages du webinaire.
 */
const MAX_AGE_DAYS = 120;

export const registrationCookieName = (e: WebinarEvent) => `pm_wbn_${e.id.replace(/[^a-z0-9]/gi, "_")}`;

export function registrationCookie(e: WebinarEvent, registrationId: string) {
  const value = createToken("registration-cookie", {
    r: registrationId,
    e: e.id,
    exp: Date.now() + MAX_AGE_DAYS * 24 * 3600 * 1000,
  });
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

/** Renvoie l'inscription prouvée par le cookie et réellement présente en base, sinon null. */
export async function currentRegistration(e: WebinarEvent): Promise<Registration | null> {
  const jar = await cookies();
  const data = verifyToken<{ r: string; e: string }>("registration-cookie", jar.get(registrationCookieName(e))?.value);
  if (!data || data.e !== e.id || typeof data.r !== "string") return null;
  try {
    const reg = await getStore().getRegistration(data.r);
    return reg && reg.eventId === e.id ? reg : null;
  } catch (err) {
    console.error("[session] lecture de l'inscription impossible", (err as Error).message);
    return null;
  }
}
