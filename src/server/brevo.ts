import { promises as fs } from "node:fs";
import path from "node:path";
import { emailSendingEnabled } from "@/lib/env";
import type { EmailContent } from "./emails/templates";

/**
 * Client Brevo (API v3) avec mode « mock ».
 * - E-mails réels uniquement si BREVO_MODE=live ET EMAIL_SENDING_ENABLED=true ET BREVO_API_KEY défini.
 * - Synchronisation des contacts réelle uniquement si BREVO_MODE=live.
 * - Sinon, tout est écrit localement dans <DATA_DIR>/mails et <DATA_DIR>/brevo-contacts.log.
 * La clé API n'est lue que côté serveur et n'est jamais journalisée.
 */

const API = "https://api.brevo.com/v3";
const TIMEOUT_MS = 10_000;

export class BrevoError extends Error {
  constructor(
    message: string,
    /** Une nouvelle tentative a du sens (429, 5xx). */
    public retryable: boolean,
    /** Issue inconnue (timeout, coupure réseau) : l'envoi a peut-être eu lieu. */
    public ambiguous: boolean,
  ) {
    super(message);
  }
}

export interface ContactPayload {
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  jobFunction: string | null;
  listIds: number[];
  eventId: string;
}

export interface OutgoingEmail extends EmailContent {
  to: { email: string; name: string };
  tags: string[];
  /** Clé technique de déduplication (id du job outbox), transmise en en-tête personnalisé. */
  dedupeKey: string;
}

function dataDir() {
  return path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || ".data/dev");
}

async function call(pathname: string, body: unknown): Promise<unknown> {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new BrevoError("BREVO_API_KEY manquant", false, false);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API}${pathname}`, {
      method: "POST",
      headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new BrevoError(`Réseau Brevo : ${(e as Error).name}`, true, true);
  } finally {
    clearTimeout(timer);
  }
  if (res.ok) return res.status === 204 ? null : res.json().catch(() => null);
  const detail = await res.text().catch(() => "");
  throw new BrevoError(`Brevo HTTP ${res.status} ${detail.slice(0, 200)}`, res.status === 429 || res.status >= 500, false);
}

export function brevoMode(): "live" | "mock" {
  return process.env.BREVO_MODE === "live" ? "live" : "mock";
}

export async function upsertContact(c: ContactPayload): Promise<void> {
  if (brevoMode() !== "live") {
    await fs.mkdir(dataDir(), { recursive: true });
    await fs.appendFile(
      path.join(dataDir(), "brevo-contacts.log"),
      JSON.stringify({ at: new Date().toISOString(), eventId: c.eventId, listIds: c.listIds, mock: true }) + "\n",
    );
    return;
  }
  await call("/contacts", {
    email: c.email,
    updateEnabled: true,
    listIds: c.listIds,
    // Noms d'attributs à aligner sur le compte Brevo de Prestamed.
    attributes: { PRENOM: c.firstName, NOM: c.lastName, ENTREPRISE: c.company, FONCTION: c.jobFunction ?? "" },
  });
}

export async function sendEmail(msg: OutgoingEmail): Promise<{ mode: "live" | "mock"; ref: string }> {
  if (!emailSendingEnabled()) {
    const dir = path.join(dataDir(), "mails");
    await fs.mkdir(dir, { recursive: true });
    const base = `${Date.now()}-${msg.dedupeKey.replace(/[^a-z0-9_.-]/gi, "_")}`;
    await fs.writeFile(path.join(dir, `${base}.html`), msg.html, "utf8");
    await fs.writeFile(path.join(dir, `${base}.txt`), `Objet : ${msg.subject}\nÀ : ${msg.to.email}\n\n${msg.text}`, "utf8");
    return { mode: "mock", ref: base };
  }
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!senderEmail) throw new BrevoError("BREVO_SENDER_EMAIL manquant", false, false);
  const res = (await call("/smtp/email", {
    sender: { email: senderEmail, name: process.env.BREVO_SENDER_NAME || "Prestamed" },
    to: [msg.to],
    subject: msg.subject,
    htmlContent: msg.html,
    textContent: msg.text,
    tags: msg.tags,
    headers: { "X-Prestamed-Dedupe": msg.dedupeKey },
  })) as { messageId?: string } | null;
  return { mode: "live", ref: res?.messageId ?? "" };
}
