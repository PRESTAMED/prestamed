import type { WebinarEvent } from "@/config/types";
import { eventEnd, eventStart } from "./datetime";

/** Le lien Teams n'est jamais inclus dans les invitations publiques. */
export const CALENDAR_LOCATION = "Microsoft Teams (lien envoyé par e-mail)";

function calendarDescription(event: WebinarEvent, pageUrl: string): string {
  return [
    event.subtitle,
    "",
    "Le lien de connexion Microsoft Teams vous est communiqué par e-mail après votre inscription.",
    `Page du webinaire : ${pageUrl}`,
    ...(event.booking.url
      ? [
          "",
          "Envie d'aller plus loin sur votre organisation ? Réservez un échange de 30 minutes avec Prestamed, sans engagement :",
          event.booking.url,
        ]
      : []),
  ].join("\n");
}

function toIcsUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Échappement RFC 5545 (TEXT). */
function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Repli des lignes à 75 octets (RFC 5545 §3.1). */
function fold(line: string): string {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let currentLen = 0;
  for (const ch of line) {
    const len = Buffer.byteLength(ch, "utf8");
    const limit = out.length === 0 ? 75 : 74;
    if (currentLen + len > limit) {
      out.push(current);
      current = "";
      currentLen = 0;
    }
    current += ch;
    currentLen += len;
  }
  out.push(current);
  return out.join("\r\n ");
}

export function buildIcs(event: WebinarEvent, pageUrl: string, now = new Date()): string | null {
  const s = eventStart(event);
  const e = eventEnd(event);
  if (!s || !e) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Prestamed//Webinaires//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@webinaires.prestamed`,
    `DTSTAMP:${toIcsUtc(now)}`,
    `DTSTART:${toIcsUtc(s)}`,
    `DTEND:${toIcsUtc(e)}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(calendarDescription(event, pageUrl))}`,
    `LOCATION:${escapeIcs(CALENDAR_LOCATION)}`,
    `URL:${pageUrl}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcs(event.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(event: WebinarEvent, pageUrl: string): string | null {
  const s = eventStart(event);
  const e = eventEnd(event);
  if (!s || !e) return null;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${toIcsUtc(s)}/${toIcsUtc(e)}`,
    details: calendarDescription(event, pageUrl),
    location: CALENDAR_LOCATION,
    ctz: "Europe/Paris",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function outlookCalendarUrl(event: WebinarEvent, pageUrl: string): string | null {
  const s = eventStart(event);
  const e = eventEnd(event);
  if (!s || !e) return null;
  const p = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title,
    startdt: s.toISOString(),
    enddt: e.toISOString(),
    body: calendarDescription(event, pageUrl),
    location: CALENDAR_LOCATION,
  });
  return `https://outlook.office.com/calendar/0/deeplink/compose?${p.toString()}`;
}
