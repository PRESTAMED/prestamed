import type { WebinarEvent } from "@/config/types";

const TZ = "Europe/Paris";

export function eventStart(event: WebinarEvent): Date | null {
  return event.schedule.startsAt ? new Date(event.schedule.startsAt) : null;
}

export function eventEnd(event: WebinarEvent): Date | null {
  const s = eventStart(event);
  return s ? new Date(s.getTime() + event.schedule.durationMinutes * 60_000) : null;
}

/** « jeudi 21 janvier 2027 » */
export function formatDateFr(d: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}

/** « 11 h 00 » */
export function formatTimeFr(d: Date): string {
  const parts = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const h = parts.find((p) => p.type === "hour")?.value ?? "00";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${h} h ${m}`;
}

/** « jeudi 21 janvier 2027, de 11 h 00 à 11 h 45 (heure de Paris) » */
export function formatSlotFr(event: WebinarEvent): string | null {
  const s = eventStart(event);
  const e = eventEnd(event);
  if (!s || !e) return null;
  return `${formatDateFr(s)}, de ${formatTimeFr(s)} à ${formatTimeFr(e)} (heure de Paris)`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

export type EventPhase = "unscheduled" | "upcoming" | "live" | "ended";

export function eventPhase(event: WebinarEvent, now = new Date()): EventPhase {
  const s = eventStart(event);
  const e = eventEnd(event);
  if (!s || !e) return "unscheduled";
  if (now < s) return "upcoming";
  if (now < e) return "live";
  return "ended";
}

export function formatChapterTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
