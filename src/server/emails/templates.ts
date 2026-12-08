import type { WebinarEvent } from "@/config/types";
import { site } from "@/config/site";
import { formatSlotFr, formatDuration } from "@/lib/datetime";
import { tokens } from "@/design/tokens";
import { baseUrl } from "@/lib/env";

/**
 * Modèles d'e-mails transactionnels (HTML + texte).
 * Rendus côté serveur et envoyés via l'API transactionnelle Brevo
 * (ou écrits dans .data/mails en mode mock). Textes PROVISOIRES à valider.
 */

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface EmailContext {
  event: WebinarEvent;
  firstName: string;
  eventUrl: string;
  confirmationUrl: string;
  icsUrl: string;
  joinUrl: string | null;
  replayUrl: string;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function layout(preheader: string, bodyHtml: string): string {
  const c = tokens.color;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(site.brandName)}</title></head>
<body style="margin:0;padding:0;background:${c.surfaceAlt};font-family:${tokens.font.sans};color:${c.ink};">
<span style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.surfaceAlt};padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${c.surface};border:1px solid ${c.border};border-radius:8px;">
<tr><td style="padding:20px 32px;border-bottom:4px solid ${c.cyan};"><img src="${esc(baseUrl())}${tokens.logo.src}" width="${tokens.logo.width}" height="${tokens.logo.height}" alt="Prestamed" style="display:block;border:0;height:auto;max-width:180px;"></td></tr>
<tr><td style="padding:28px 32px;font-size:16px;line-height:1.6;">${bodyHtml}</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid ${c.border};font-size:12px;line-height:1.5;color:${c.muted};">
Vous recevez cet e-mail suite à votre inscription à un webinaire Prestamed.<br>
Données personnelles : ${esc(site.legal.dpoContact)}<br>
${esc(site.legal.publisher)}
</td></tr>
</table></td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  const c = tokens.color;
  return `<p style="margin:24px 0;"><a href="${esc(href)}" style="display:inline-block;background:${c.primary};color:${c.onPrimary};text-decoration:none;font-weight:600;padding:12px 20px;border-radius:${tokens.radius.button};">${esc(label)}</a></p>`;
}

function slot(event: WebinarEvent): string {
  return formatSlotFr(event) ?? "Date communiquée prochainement";
}

function joinBlockHtml(ctx: EmailContext): string {
  if (ctx.event.teams.mode === "teams-registration") {
    return `<p>Pour recevoir votre lien de connexion personnel Microsoft Teams, finalisez votre inscription sur la page Teams de l'événement si ce n'est pas déjà fait.</p>`;
  }
  if (!ctx.joinUrl) {
    return `<p><strong>Le lien de connexion Microsoft Teams vous sera envoyé dans un prochain e-mail.</strong></p>`;
  }
  return `${button(ctx.joinUrl, "Rejoindre le webinaire sur Teams")}
<p style="font-size:14px;color:${tokens.color.muted};">Merci de ne pas transférer ce lien : il est réservé aux personnes inscrites.</p>`;
}

function joinBlockText(ctx: EmailContext): string {
  if (ctx.event.teams.mode === "teams-registration") return "Finalisez votre inscription sur la page Teams de l'événement pour recevoir votre lien de connexion.";
  if (!ctx.joinUrl) return "Le lien de connexion Microsoft Teams vous sera envoyé dans un prochain e-mail.";
  return `Rejoindre le webinaire sur Teams : ${ctx.joinUrl}\n(Merci de ne pas transférer ce lien : il est réservé aux personnes inscrites.)`;
}

function bookingHtml(event: WebinarEvent, intro: string): string {
  if (!event.booking.url) return "";
  return `<p>${esc(intro)}</p>
${button(event.booking.url, event.booking.label)}`;
}

function bookingText(event: WebinarEvent, intro: string): string {
  return event.booking.url ? `\n${intro}\n${event.booking.label} : ${event.booking.url}\n` : "";
}

const BOOKING_BEFORE = "Vous souhaitez évoquer votre organisation sans attendre le webinaire ? Réservez un échange de 30 minutes avec notre équipe, sans engagement.";
const BOOKING_REMINDER = "Vous souhaitez appliquer la méthode à votre organisation ? Réservez dès maintenant un échange de 30 minutes avec notre équipe après le webinaire, sans engagement.";
const BOOKING_AFTER = "Pour appliquer la méthode à votre organisation, réservez un échange de 30 minutes avec notre équipe, sans engagement.";

export function confirmationEmail(ctx: EmailContext): EmailContent {
  const { event } = ctx;
  const subject = `Votre inscription est confirmée : ${event.title}`;
  const html = layout(
    `Rendez-vous le ${slot(event)}.`,
    `<p>Bonjour ${esc(ctx.firstName)},</p>
<p>Votre inscription au webinaire <strong>« ${esc(event.title)} »</strong> est bien enregistrée.</p>
<p><strong>Quand :</strong> ${esc(slot(event))}<br><strong>Durée :</strong> ${esc(formatDuration(event.schedule.durationMinutes))}<br><strong>Format :</strong> ${esc(event.format)}</p>
${joinBlockHtml(ctx)}
<p><a href="${esc(ctx.icsUrl)}">Ajouter l'événement à mon agenda (.ics)</a></p>
<p>Nous vous enverrons un rappel la veille et une heure avant le début.</p>
${bookingHtml(event, BOOKING_BEFORE)}
<p>À très bientôt,<br>L'équipe Prestamed</p>`,
  );
  const text = `Bonjour ${ctx.firstName},

Votre inscription au webinaire « ${event.title} » est bien enregistrée.

Quand : ${slot(event)}
Durée : ${formatDuration(event.schedule.durationMinutes)}
Format : ${event.format}

${joinBlockText(ctx)}

Ajouter à mon agenda : ${ctx.icsUrl}

Nous vous enverrons un rappel la veille et une heure avant le début.
${bookingText(event, BOOKING_BEFORE)}
L'équipe Prestamed`;
  return { subject, html, text };
}

export function reminderEmail(ctx: EmailContext, kind: "j1" | "h1"): EmailContent {
  const { event } = ctx;
  const when = kind === "j1" ? "demain" : "dans une heure";
  const subject = kind === "j1" ? `Rappel : notre webinaire a lieu demain` : `C'est dans une heure : ${event.title}`;
  const html = layout(
    `Le webinaire commence ${when}.`,
    `<p>Bonjour ${esc(ctx.firstName)},</p>
<p>Le webinaire <strong>« ${esc(event.title)} »</strong> commence ${when}.</p>
<p><strong>Quand :</strong> ${esc(slot(event))}</p>
${joinBlockHtml(ctx)}
<p>Conseil : connectez-vous quelques minutes avant le début pour vérifier votre son.</p>
${bookingHtml(event, BOOKING_REMINDER)}
<p>L'équipe Prestamed</p>`,
  );
  const text = `Bonjour ${ctx.firstName},

Le webinaire « ${event.title} » commence ${when}.
Quand : ${slot(event)}

${joinBlockText(ctx)}
${bookingText(event, BOOKING_REMINDER)}
L'équipe Prestamed`;
  return { subject, html, text };
}

export function replayEmail(ctx: EmailContext): EmailContent {
  const { event } = ctx;
  const subject = `Le replay est disponible : ${event.title}`;
  const html = layout(
    "Le replay du webinaire est disponible.",
    `<p>Bonjour ${esc(ctx.firstName)},</p>
<p>Le replay du webinaire <strong>« ${esc(event.title)} »</strong> est disponible.</p>
${button(ctx.replayUrl, "Regarder le replay")}
${bookingHtml(event, BOOKING_AFTER)}
<p>L'équipe Prestamed</p>`,
  );
  const text = `Bonjour ${ctx.firstName},

Le replay du webinaire « ${event.title} » est disponible :
${ctx.replayUrl}
${bookingText(event, BOOKING_AFTER)}
L'équipe Prestamed`;
  return { subject, html, text };
}
