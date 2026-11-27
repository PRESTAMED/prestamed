import { freshStore } from "./setup";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { suiviVisitesMultisite } from "@/config/events/suivi-visites-multisite";
import { createFormToken } from "@/lib/signing";
import { registerForEvent } from "@/server/registration";
import { processOutbox } from "@/server/outbox";
import { setStore } from "@/server/store";
import type { Store } from "@/server/store/types";
import * as brevo from "@/server/brevo";

const event = suiviVisitesMultisite;
const NOW = new Date("2026-12-01T09:00:00Z");

let emailCounter = 0;
function fields(over: Record<string, unknown> = {}) {
  return {
    firstName: "Camille",
    lastName: "Durand",
    email: `camille.durand.${++emailCounter}@exemple-entreprise.fr`,
    company: "Exemple SAS",
    jobFunction: "",
    marketingOptIn: false,
    website: "",
    formToken: createFormToken(event.slug, NOW.getTime() - 10_000),
    ...over,
  };
}

let ipCounter = 0;
const ip = () => `10.0.0.${++ipCounter}`;

describe("inscription", () => {
  let ctx: ReturnType<typeof freshStore>;
  beforeEach(() => {
    ctx = freshStore();
    process.env.FORM_MIN_FILL_MS = "2500";
  });

  it("enregistre une seule fois une même personne (idempotence) et ne duplique pas les jobs", async () => {
    const a = await registerForEvent(event, { fields: fields({ email: "camille.durand@exemple-entreprise.fr" }), ip: ip(), now: NOW });
    const b = await registerForEvent(event, { fields: fields({ email: "CAMILLE.DURAND@exemple-entreprise.fr" }), ip: ip(), now: NOW });
    expect(a).toMatchObject({ ok: true, status: "created" });
    expect(b).toMatchObject({ ok: true, status: "existing" });
    expect(a.ok && b.ok && a.registrationId === b.registrationId).toBe(true);
    expect(await ctx.store.listRegistrations(event.id)).toHaveLength(1);
    const jobs = await ctx.store.listJobs(event.id);
    expect(jobs.map((j) => j.type).sort()).toEqual(["brevo.upsert_contact", "email.confirmation", "email.reminder_h1", "email.reminder_j1"]);
  });

  it("enregistre la version de la notice et le consentement marketing distinct", async () => {
    await registerForEvent(event, { fields: fields({ marketingOptIn: true }), ip: ip(), now: NOW });
    const data = JSON.parse(readFileSync(path.join(ctx.dir, "store.json"), "utf8"));
    expect(data.consents).toHaveLength(2);
    expect(data.consents.find((c: { kind: string }) => c.kind === "marketing").granted).toBe(true);
    expect(data.registrations[0].marketingOptIn).toBe(true);
  });

  it("rejette le champ piège, les soumissions trop rapides et les jetons absents", async () => {
    expect(await registerForEvent(event, { fields: fields({ website: "http://spam" }), ip: ip(), now: NOW })).toMatchObject({ ok: false, code: "spam" });
    expect(
      await registerForEvent(event, { fields: fields({ formToken: createFormToken(event.slug, NOW.getTime() - 500) }), ip: ip(), now: NOW }),
    ).toMatchObject({ ok: false, code: "too_fast" });
    expect(await registerForEvent(event, { fields: fields({ formToken: "x.y" }), ip: ip(), now: NOW })).toMatchObject({ ok: false, code: "spam" });
    expect(await ctx.store.listRegistrations(event.id)).toHaveLength(0);
  });

  it("renvoie les erreurs par champ", async () => {
    const r = await registerForEvent(event, { fields: fields({ email: "x@gmail.com", firstName: "" }), ip: ip(), now: NOW });
    expect(r.ok).toBe(false);
    if (!r.ok && r.code === "validation") {
      expect(r.fieldErrors.email).toMatch(/professionnelle/);
      expect(r.fieldErrors.firstName).toMatch(/Prénom/);
    } else throw new Error("validation attendue");
  });

  it("limite les tentatives par IP", async () => {
    const sameIp = "192.0.2.99";
    const results = [];
    for (let i = 0; i < 7; i++) {
      results.push(await registerForEvent(event, { fields: fields({ email: `p${i}@exemple-entreprise.fr` }), ip: sameIp, now: NOW }));
    }
    expect(results.filter((r) => !r.ok && r.code === "rate_limited").length).toBeGreaterThan(0);
  });

  it("ne confirme rien si le stockage échoue", async () => {
    const failing = { register: async () => { throw new Error("db down"); }, incrementCounter: async () => {} } as unknown as Store;
    setStore(failing);
    const r = await registerForEvent(event, { fields: fields(), ip: ip(), now: NOW });
    expect(r).toMatchObject({ ok: false, code: "unavailable" });
  });

  it("refuse les inscriptions après la fin du webinaire", async () => {
    const r = await registerForEvent(event, { fields: fields(), ip: ip(), now: new Date("2027-02-01T00:00:00Z") });
    expect(r).toMatchObject({ ok: false, code: "closed" });
  });
});

describe("outbox Brevo", () => {
  let ctx: ReturnType<typeof freshStore>;
  beforeEach(() => {
    ctx = freshStore();
    vi.restoreAllMocks();
  });

  async function registerOne() {
    const r = await registerForEvent(event, { fields: fields(), ip: ip(), now: NOW });
    if (!r.ok) throw new Error("inscription attendue");
    return r.registrationId;
  }

  it("envoie la confirmation une seule fois, même si le traitement est relancé", async () => {
    process.env.TEAMS_URL_SUIVI_VISITES_MULTISITE = "https://teams.microsoft.com/l/meetup-join/TEST";
    await registerOne();
    const r1 = await processOutbox({ now: NOW });
    const r2 = await processOutbox({ now: NOW });
    expect(r1.sent).toBe(2); // contact + confirmation ; rappels pas encore dus
    expect(r2.claimed).toBe(0);
    const mails = readdirSync(path.join(ctx.dir, "mails")).filter((f) => f.endsWith(".txt"));
    expect(mails).toHaveLength(1);
    const txt = readFileSync(path.join(ctx.dir, "mails", mails[0]!), "utf8");
    expect(txt).toContain("Votre inscription est confirmée");
    expect(txt).toContain("https://teams.microsoft.com/l/meetup-join/TEST");
  });

  it("envoie le rappel J-1 à l'heure prévue puis l'annule s'il est trop tard", async () => {
    await registerOne();
    await processOutbox({ now: NOW });
    const j1 = await processOutbox({ now: new Date("2027-01-20T10:00:00Z") });
    expect(j1.sent).toBe(1);
    const late = await processOutbox({ now: new Date("2027-01-21T10:30:00Z") }); // après le début : H-1 annulé
    expect(late.cancelled).toBe(1);
  });

  it("issue incertaine (timeout) : needs_review, jamais de renvoi automatique", async () => {
    await registerOne();
    vi.spyOn(brevo, "sendEmail").mockRejectedValue(new brevo.BrevoError("timeout", true, true));
    const r = await processOutbox({ now: NOW });
    expect(r.needsReview).toBe(1);
    vi.restoreAllMocks();
    const again = await processOutbox({ now: new Date(NOW.getTime() + 3600_000) });
    expect(again.sent).toBe(0);
    const job = (await ctx.store.listJobs(event.id)).find((j) => j.type === "email.confirmation")!;
    expect(job.status).toBe("needs_review");
  });

  it("erreur explicite 5xx : nouvelle tentative différée puis succès", async () => {
    await registerOne();
    const spy = vi.spyOn(brevo, "sendEmail").mockRejectedValueOnce(new brevo.BrevoError("HTTP 503", true, false));
    const r = await processOutbox({ now: NOW });
    expect(r.retried).toBe(1);
    spy.mockRestore();
    const later = await processOutbox({ now: new Date(NOW.getTime() + 10 * 60_000) });
    expect(later.sent).toBe(1);
  });

  it("synchronisation contact en échec : reprise sans perte", async () => {
    await registerOne();
    vi.spyOn(brevo, "upsertContact").mockRejectedValueOnce(new brevo.BrevoError("HTTP 500", true, false));
    const r = await processOutbox({ now: NOW });
    expect(r.retried).toBe(1);
    vi.restoreAllMocks();
    const later = await processOutbox({ now: new Date(NOW.getTime() + 10 * 60_000) });
    expect(later.sent).toBe(1);
  });

  it("un envoi interrompu (verrou expiré en « sending ») passe en needs_review", async () => {
    await registerOne();
    const jobs = await ctx.store.listJobs(event.id);
    const conf = jobs.find((j) => j.type === "email.confirmation")!;
    await ctx.store.updateJob(conf.id, { status: "sending", lockedUntil: new Date(NOW.getTime() - 1000).toISOString() });
    await processOutbox({ now: NOW });
    const after = (await ctx.store.listJobs(event.id)).find((j) => j.id === conf.id)!;
    expect(after.status).toBe("needs_review");
  });
});
