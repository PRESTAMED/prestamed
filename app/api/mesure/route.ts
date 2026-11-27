import { NextResponse, type NextRequest } from "next/server";
import { getEvent } from "@/config";
import { CLIENT_METRICS, recordMetric, type MetricName } from "@/server/metrics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Réception des événements de mesure agrégés (aucune donnée personnelle acceptée). */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = JSON.parse((await req.text()).slice(0, 512));
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const { slug, name } = (body ?? {}) as { slug?: unknown; name?: unknown };
  if (typeof slug !== "string" || typeof name !== "string" || !(CLIENT_METRICS as readonly string[]).includes(name)) {
    return new NextResponse(null, { status: 400 });
  }
  const event = getEvent(slug);
  if (!event) return new NextResponse(null, { status: 404 });
  await recordMetric(event.id, name as MetricName);
  return new NextResponse(null, { status: 204 });
}
