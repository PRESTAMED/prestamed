import "./setup";
import { describe, expect, it } from "vitest";
import { checkFormToken, checkReplayToken, createFormToken, createReplayToken, createToken, verifyToken } from "@/lib/signing";
import { buildIcs, googleCalendarUrl, outlookCalendarUrl } from "@/lib/calendar";
import { suiviVisitesMultisite as event } from "@/config/events/suivi-visites-multisite";
import { formatSlotFr } from "@/lib/datetime";
import { findPlaceholders, isPublishable } from "@/lib/publication";

describe("jetons signés", () => {
  it("rejette un formulaire soumis trop vite, accepte après le délai", () => {
    const t0 = 1_000_000;
    const tok = createFormToken("abc", t0);
    expect(checkFormToken(tok, "abc", 2500, t0 + 1000)).toEqual({ ok: false, reason: "too_fast" });
    expect(checkFormToken(tok, "abc", 2500, t0 + 3000)).toEqual({ ok: true });
    expect(checkFormToken(tok, "autre", 2500, t0 + 3000)).toEqual({ ok: false, reason: "invalid" });
    expect(checkFormToken(undefined, "abc", 0)).toEqual({ ok: false, reason: "invalid" });
  });

  it("détecte une falsification", () => {
    const tok = createToken("registration-cookie", { r: "id-1", e: "evt" });
    const [p, s] = tok.split(".");
    const forged = Buffer.from(JSON.stringify({ r: "id-2", e: "evt" })).toString("base64url") + "." + s;
    expect(verifyToken("registration-cookie", tok)).toMatchObject({ r: "id-1" });
    expect(verifyToken("registration-cookie", forged)).toBeNull();
    // séparation de domaine : un jeton d'un autre usage est refusé
    expect(verifyToken("replay-link", `${p}.${s}`)).toBeNull();
  });

  it("lien replay : valide pour le bon webinaire, expire", () => {
    const tok = createReplayToken("w1", 1);
    expect(checkReplayToken(tok, "w1")).toBe(true);
    expect(checkReplayToken(tok, "w2")).toBe(false);
    expect(checkReplayToken(createReplayToken("w1", -1), "w1")).toBe(false);
  });
});

describe("agenda", () => {
  it("génère un .ics conforme, en UTC, sans lien Teams", () => {
    process.env.TEAMS_URL_SUIVI_VISITES_MULTISITE = "https://teams.microsoft.com/l/meetup-join/SECRET";
    const ics = buildIcs(event, "https://exemple.test/webinaire/x", new Date("2026-11-27T10:00:00Z"))!;
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20270121T100000Z"); // 11 h Paris (UTC+1 en hiver)
    expect(ics).toContain("DTEND:20270121T104500Z");
    expect(ics).not.toContain("teams.microsoft.com");
    for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line, "utf8")).toBeLessThanOrEqual(75);
    expect(googleCalendarUrl(event, "https://x")).toContain("dates=20270121T100000Z%2F20270121T104500Z");
    expect(outlookCalendarUrl(event, "https://x")).toContain("startdt=2027-01-21T10%3A00%3A00.000Z");
  });

  it("formate l'horaire en heure de Paris", () => {
    expect(formatSlotFr(event)).toBe("jeudi 21 janvier 2027, de 11 h 00 à 11 h 45 (heure de Paris)");
  });
});

describe("garde-fou de publication", () => {
  it("l'événement exemple n'est pas publiable tant que tout n'est pas validé", () => {
    const check = isPublishable(event);
    expect(check.ok).toBe(false);
    expect(check.reasons.join(" ")).toMatch(/Date\/heure non validée/);
    expect(findPlaceholders(event).length).toBeGreaterThan(0);
  });
});
