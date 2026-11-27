import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent } from "@/config";
import { googleCalendarUrl, outlookCalendarUrl } from "@/lib/calendar";
import { formatDuration, formatSlotFr } from "@/lib/datetime";
import { appEnv } from "@/lib/env";
import { absolute, eventPath, icsPath } from "@/server/links";
import { currentRegistration } from "@/server/session";
import { CalendarButtons } from "@/components/CalendarButtons";
import { PreviewBanner, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { TrackView, TrackedLink } from "@/components/Tracking";
import { Txt } from "@/components/Txt";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getEvent((await params).slug);
  return { title: event ? `Inscription – ${event.title}` : "Inscription", robots: { index: false, follow: false } };
}

export default async function ConfirmationPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const event = getEvent(slug);
  if (!event) notFound();

  const registration = await currentRegistration(event);
  const testMode = appEnv() !== "production" && sp.mode === "test";
  const confirmed = !!registration || testMode;

  if (!confirmed) {
    return (
      <>
        <PreviewBanner event={event} />
        <SiteHeader />
        <main id="contenu" className="section">
          <div className="container narrow">
            <span className="status-icon status-icon--neutral" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24">
                <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2zm0-8h-2V7h2z" fill="currentColor" />
              </svg>
            </span>
            <h1>Aucune inscription trouvée sur cet appareil</h1>
            <p>
              Nous ne retrouvons pas d&apos;inscription au webinaire « <Txt value={event.title} /> » depuis ce navigateur. Si vous vous êtes déjà
              inscrit, l&apos;e-mail de confirmation contient toutes les informations utiles.
            </p>
            <Link className="btn" href={`${eventPath(event)}#inscription`}>
              Accéder au formulaire d&apos;inscription
            </Link>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const pageUrl = absolute(eventPath(event));
  const google = googleCalendarUrl(event, pageUrl);
  const outlook = outlookCalendarUrl(event, pageUrl);
  const slot = formatSlotFr(event);
  const teamsRegistration = event.teams.mode === "teams-registration" && event.teams.registrationUrl;

  return (
    <>
      <PreviewBanner event={event} />
      <SiteHeader />
      <TrackView slug={event.slug} name="confirmation_view" />
      <main id="contenu" className="section">
        <div className="container narrow">
          {testMode && !registration && (
            <div className="alert alert--info" role="note">
              <strong>Mode test explicite</strong> — aucune inscription réelle n&apos;est associée à cet affichage.
            </div>
          )}
          <span className="status-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.4-1.4z" fill="currentColor" />
            </svg>
          </span>
          <h1>Votre inscription est confirmée</h1>
          <p className="hero__lead">
            Merci ! Votre place est réservée pour le webinaire <strong>« <Txt value={event.title} /> »</strong>.
          </p>

          <ul className="meta-list" aria-label="Rappel de l'événement">
            <li>
              <span className="meta-label">Date et horaire</span>
              <span className="meta-value">{slot ?? "Communiqués prochainement par e-mail"}</span>
            </li>
            <li>
              <span className="meta-label">Fuseau horaire</span>
              <span className="meta-value">Europe/Paris (heure de Paris)</span>
            </li>
            <li>
              <span className="meta-label">Durée</span>
              <span className="meta-value">{formatDuration(event.schedule.durationMinutes)}</span>
            </li>
            <li>
              <span className="meta-label">Format</span>
              <span className="meta-value">{event.format}</span>
            </li>
          </ul>

          {teamsRegistration && (
            <div className="card" style={{ marginBottom: 24 }}>
              <h2>Dernière étape : votre accès Teams</h2>
              <p>
                Cet événement utilise l&apos;inscription Microsoft Teams. Pour recevoir votre lien de connexion personnel, finalisez votre
                inscription sur la page Teams de l&apos;événement.
              </p>
              <a className="btn" href={event.teams.registrationUrl!} target="_blank" rel="noopener">
                Finaliser mon accès Teams<span className="sr-only"> (nouvel onglet)</span>
              </a>
            </div>
          )}

          {google && outlook && (
            <section aria-labelledby="t-agenda" style={{ margin: "32px 0" }}>
              <h2 id="t-agenda">Ajoutez le webinaire à votre agenda</h2>
              <CalendarButtons slug={event.slug} icsHref={icsPath(event)} googleHref={google} outlookHref={outlook} />
              <p className="field__hint">L&apos;invitation ne contient pas le lien de connexion : il vous est envoyé par e-mail.</p>
            </section>
          )}

          <section aria-labelledby="t-suite" style={{ margin: "32px 0" }}>
            <h2 id="t-suite">Et maintenant ?</h2>
            <ol className="steps">
              <li>
                <strong>Consultez votre boîte de réception.</strong> Un e-mail de confirmation vous est envoyé dans les minutes qui suivent. Pensez
                à vérifier vos courriers indésirables.
              </li>
              <li>
                <strong>Retrouvez votre lien de connexion.</strong>{" "}
                {teamsRegistration
                  ? "Il vous sera adressé par Microsoft Teams une fois votre accès finalisé."
                  : "Le lien Microsoft Teams figure dans l'e-mail de confirmation et dans les rappels envoyés la veille et une heure avant le début."}
              </li>
              <li>
                <strong>Le jour J,</strong> connectez-vous quelques minutes avant le début pour vérifier votre son.
              </li>
            </ol>
          </section>

          {(event.confirmationResource || event.booking.url) && (
            <section className="card" aria-labelledby="t-option">
              <h2 id="t-option">En attendant le webinaire (facultatif)</h2>
              {event.confirmationResource && (
                <p>
                  <TrackedLink slug={event.slug} metric="resource_click" href={event.confirmationResource.href} download>
                    {event.confirmationResource.title} ({event.confirmationResource.format})
                  </TrackedLink>
                </p>
              )}
              {event.booking.url && (
                <>
                  <p>Vous souhaitez évoquer votre organisation dès maintenant ? Vous pouvez réserver un échange avec notre équipe.</p>
                  <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn btn--secondary" external>
                    {event.booking.label}
                  </TrackedLink>
                </>
              )}
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
