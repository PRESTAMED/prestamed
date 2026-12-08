import { describe, expect, it } from "vitest";
import { getEvent } from "@/config";
import { confirmationEmail, reminderEmail, replayEmail, type EmailContext } from "@/server/emails/templates";

const event = getEvent("simplifier-suivi-visites-medicales-multisite")!;
const ctx: EmailContext = {
  event,
  firstName: "Camille",
  eventUrl: "https://exemple.test/webinaire",
  joinUrl: null,
  confirmationUrl: "https://exemple.test/confirmation",
  icsUrl: "https://exemple.test/agenda.ics",
  replayUrl: "https://exemple.test/replay",
};
const BOOKING = "https://calendly.com/daniel-wantz-prestamed/30min";

describe("lien de prise de rendez-vous dans les e-mails", () => {
  it.each([
    ["confirmation", () => confirmationEmail(ctx)],
    ["rappel J-1", () => reminderEmail(ctx, "j1")],
    ["rappel H-1", () => reminderEmail(ctx, "h1")],
    ["replay", () => replayEmail(ctx)],
  ])("%s : HTML et texte contiennent le lien Calendly", (_, build) => {
    const mail = build();
    expect(mail.html).toContain(BOOKING);
    expect(mail.text).toContain(BOOKING);
    expect(mail.html).toContain("Réserver un échange de 30 min");
  });
});
