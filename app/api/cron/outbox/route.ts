import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { applyRetention, enqueueReplayNotifications, processOutbox } from "@/server/outbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Appelé par Vercel Cron (toutes les 10 min) : replays à notifier, envoi des jobs dus, conservation. */
export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const replayQueued = await enqueueReplayNotifications();
  const report = await processOutbox({ limit: 100 });
  const purged = await applyRetention();
  return NextResponse.json({ ok: true, replayQueued, report, purged });
}
