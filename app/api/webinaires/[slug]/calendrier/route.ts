import { NextResponse } from "next/server";
import { getEvent } from "@/config";
import { buildIcs } from "@/lib/calendar";
import { absolute, eventPath } from "@/server/links";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const event = getEvent(slug);
  if (!event) return new NextResponse("Webinaire introuvable.", { status: 404 });
  const ics = buildIcs(event, absolute(eventPath(event)));
  if (!ics) return new NextResponse("Date non encore fixée.", { status: 404 });
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="webinaire-prestamed-${event.slug}.ics"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
