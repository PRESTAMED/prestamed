import { NextResponse, after, type NextRequest } from "next/server";
import { getEvent } from "@/config";
import { registerForEvent } from "@/server/registration";
import { registrationCookie } from "@/server/session";
import { processOutbox } from "@/server/outbox";
import { confirmationPath, eventPath } from "@/server/links";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 8 * 1024;

function clientIp(req: NextRequest): string {
  return req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

async function readFields(req: NextRequest): Promise<{ fields: Record<string, unknown>; isForm: boolean } | null> {
  const type = req.headers.get("content-type") ?? "";
  const raw = await req.text();
  if (raw.length > MAX_BODY) return null;
  if (type.includes("application/json")) {
    try {
      const data = JSON.parse(raw);
      return data && typeof data === "object" && !Array.isArray(data) ? { fields: data, isForm: false } : null;
    } catch {
      return null;
    }
  }
  if (type.includes("application/x-www-form-urlencoded")) {
    return { fields: Object.fromEntries(new URLSearchParams(raw)), isForm: true };
  }
  return null;
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const event = getEvent(slug);
  if (!event) return NextResponse.json({ ok: false, code: "not_found", message: "Webinaire introuvable." }, { status: 404 });

  // Protection CSRF basique : l'origine doit être le site lui-même.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ ok: false, code: "forbidden", message: "Origine non autorisée." }, { status: 403 });
  }

  const body = await readFields(req);
  if (!body) return NextResponse.json({ ok: false, code: "bad_request", message: "Requête invalide." }, { status: 400 });

  const outcome = await registerForEvent(event, { fields: body.fields, ip: clientIp(req) });

  if (outcome.ok) {
    after(async () => {
      // Envoi immédiat de la confirmation ; en cas d'échec, le cron reprendra le job.
      await processOutbox({ limit: 10 }).catch((e) => console.error("[after] outbox", (e as Error).message));
    });
    const redirectTo = confirmationPath(event);
    const res = body.isForm
      ? NextResponse.redirect(new URL(redirectTo, req.nextUrl.origin), 303)
      : NextResponse.json({ ok: true, status: outcome.status, redirectTo }, { status: outcome.status === "created" ? 201 : 200 });
    const c = registrationCookie(event, outcome.registrationId, outcome.firstName);
    res.cookies.set(c.name, c.value, c.options);
    return res;
  }

  const status =
    outcome.code === "validation" ? 422 : outcome.code === "rate_limited" ? 429 : outcome.code === "closed" ? 409 : outcome.code === "unavailable" ? 503 : 400;

  if (body.isForm) {
    const url = new URL(`${eventPath(event)}?erreur=${outcome.code}#inscription`, req.nextUrl.origin);
    return NextResponse.redirect(url, 303);
  }
  const res = NextResponse.json(outcome, { status });
  if (outcome.code === "rate_limited" && outcome.retryAfterSec) res.headers.set("Retry-After", String(outcome.retryAfterSec));
  return res;
}
