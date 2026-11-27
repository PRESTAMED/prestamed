import { afterEach, describe, expect, it } from "vitest";
import { getEvent, listEvents } from "@/config";
import { setStore, getStore } from "@/server/store";

describe("garde-fous de production", () => {
  const prev = process.env.APP_ENV;
  afterEach(() => {
    process.env.APP_ENV = prev;
    setStore(null);
  });

  it("aucun événement non validé ni jeu de recette n'est servi en production", () => {
    process.env.APP_ENV = "production";
    expect(getEvent("simplifier-suivi-visites-medicales-multisite")).toBeNull();
    expect(getEvent("recette-replay-disponible")).toBeNull();
    expect(listEvents()).toHaveLength(0);
  });

  it("les deux événements sont visibles en préversion", () => {
    process.env.APP_ENV = "preview";
    expect(listEvents().map((e) => e.slug)).toContain("simplifier-suivi-visites-medicales-multisite");
  });

  it("le stockage fichier et l'absence de secret sont refusés en production", async () => {
    process.env.APP_ENV = "production";
    const prevDriver = process.env.STORAGE_DRIVER;
    delete process.env.STORAGE_DRIVER;
    setStore(null);
    expect(() => getStore()).toThrow(/interdit en production/);
    process.env.STORAGE_DRIVER = prevDriver;
    const prevSecret = process.env.APP_SIGNING_SECRET;
    delete process.env.APP_SIGNING_SECRET;
    const { signingSecret } = await import("@/lib/env");
    expect(() => signingSecret()).toThrow(/APP_SIGNING_SECRET/);
    process.env.APP_SIGNING_SECRET = prevSecret;
  });
});
