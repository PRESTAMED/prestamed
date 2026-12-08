import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined) }),
}));

import { getEvent } from "@/config";
import { setStore } from "@/server/store";
import type { Store } from "@/server/store/types";
import { currentRegistration, registrationCookie } from "@/server/session";

const event = getEvent("simplifier-suivi-visites-medicales-multisite")!;
const emptyStore = { getRegistration: async () => null } as unknown as Store;

describe("preuve d'inscription (cookie signé)", () => {
  beforeEach(() => {
    jar.clear();
    setStore(emptyStore);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    setStore(null);
  });

  it("préversion + stockage fichier : confirme sur la seule preuve signée (instances Vercel non partagées)", async () => {
    vi.stubEnv("APP_ENV", "preview");
    vi.stubEnv("STORAGE_DRIVER", "file");
    const c = registrationCookie(event, "reg_123", "Camille");
    jar.set(c.name, c.value);
    expect(await currentRegistration(event)).toEqual({ id: "reg_123", firstName: "Camille", source: "cookie" });
  });

  it("Supabase : l'inscription doit exister en base", async () => {
    vi.stubEnv("APP_ENV", "preview");
    vi.stubEnv("STORAGE_DRIVER", "supabase");
    const c = registrationCookie(event, "reg_123", "Camille");
    jar.set(c.name, c.value);
    expect(await currentRegistration(event)).toBeNull();
  });

  it("cookie falsifié ou absent : aucune confirmation", async () => {
    vi.stubEnv("APP_ENV", "preview");
    vi.stubEnv("STORAGE_DRIVER", "file");
    expect(await currentRegistration(event)).toBeNull();
    const c = registrationCookie(event, "reg_123", "Camille");
    jar.set(c.name, c.value.slice(0, -2) + "xx");
    expect(await currentRegistration(event)).toBeNull();
  });
});
