import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent } from "@/config";
import { googleCalendarUrl, outlookCalendarUrl } from "@/lib/calendar";
import { eventStart, formatDateFr, formatDuration, formatTimeFr } from "@/lib/datetime";
import { appEnv } from "@/lib/env";
import { absolute, eventPath, icsPath } from "@/server/links";
import { currentRegistration } from "@/server/session";
import { headers } from "next/headers";
import { site } from "@/config/site";
import { CalendarButtons } from "@/components/CalendarButtons";
import { Countdown } from "@/components/Countdown";
import { ShareInvite } from "@/components/ShareInvite";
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

  // Lien public de la page d'inscription (domaine réellement consulté), sans aucune donnée personnelle.
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const shareBase = process.env.APP_BASE_URL || (host ? `${h.get("x-forwarded-proto") || "https"}://${host}` : absolute(""));
  const shareUrl = `${shareBase.replace(/\/$/, "")}${eventPath(event)}`;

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
  const start = eventStart(event);
  const provisionalDate = !event.schedule.validated;
  const showDev = appEnv() !== "production";
  const teamsRegistration = event.teams.mode === "teams-registration" && event.teams.registrationUrl;
  const firstName = registration?.firstName ?? null;
  const speaker = event.speakers[0];

  return (
    <>
      <PreviewBanner event={event} />
      <SiteHeader />
      <TrackView slug={event.slug} name="confirmation_view" />
      <main id="contenu">
        {/* 1. Bandeau de confirmation + progression */}
        <section className="hero hero--thanks" aria-labelledby="titre">
          <div className="container">
            {testMode && !registration && (
              <div className="alert alert--info" role="note">
                <strong>Mode test explicite</strong> — aucune inscription réelle n&apos;est associée à cet affichage.
              </div>
            )}
            <div className="progress" aria-label="Progression de votre inscription">
              <div className="progress__bar" aria-hidden="true">
                <span style={{ width: "66%" }} />
              </div>
              <ol className="progress__steps">
                <li className="is-done">Inscription confirmée</li>
                <li className="is-current">Ajout à l&apos;agenda</li>
                <li>Participation au webinaire</li>
              </ol>
            </div>

            <div className="hero__grid">
              <div>
                <span className="status-icon" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24">
                    <path d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.4-1.4z" fill="currentColor" />
                  </svg>
                </span>
                <span className="eyebrow">Inscription confirmée</span>
                <h1 id="titre">
                  {firstName ? <>Merci {firstName}, votre place est réservée&nbsp;!</> : <>Merci, votre place est réservée&nbsp;!</>}
                </h1>
                <p className="hero__lead">
                  Vous participerez au webinaire <strong>« <Txt value={event.title} /> »</strong>. Il reste une étape importante : bloquer le
                  créneau dans votre agenda.
                </p>
                <ul className="meta-list" aria-label="Rappel de l'événement">
                  <li>
                    <span className="meta-label">Date</span>
                    <span className="meta-value">
                      {start ? formatDateFr(start) : "Communiquée prochainement par e-mail"}{" "}
                      {provisionalDate && showDev && <span className="badge badge--warning">Provisoire</span>}
                    </span>
                  </li>
                  <li>
                    <span className="meta-label">Horaire (heure de Paris)</span>
                    <span className="meta-value">{start ? formatTimeFr(start) : "—"}</span>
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
              </div>

              <div className="form-card thanks-card">
                <h2>Début du webinaire dans</h2>
                {start ? <Countdown startsAt={start.toISOString()} /> : <p>La date vous sera communiquée par e-mail.</p>}
                {google && outlook && (
                  <>
                    <p className="thanks-card__label">Ajoutez-le à votre agenda en un clic :</p>
                    <CalendarButtons slug={event.slug} icsHref={icsPath(event)} googleHref={google} outlookHref={outlook} />
                    <p className="field__hint">L&apos;invitation ne contient pas le lien de connexion : il vous est envoyé par e-mail.</p>
                  </>
                )}
                {event.booking.url && (
                  <div className="booking-box">
                    <p>
                      <strong>Une question sur votre organisation ?</strong> Réservez un échange de 30 minutes avec notre équipe, sans engagement.
                    </p>
                    <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn btn--secondary" external>
                      {event.booking.label}
                      <span className="sr-only"> (nouvel onglet)</span>
                    </TrackedLink>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Les étapes pour ne rien manquer */}
        <section className="section" aria-labelledby="t-suite">
          <div className="container">
            <span className="eyebrow">Pour ne rien manquer</span>
            <h2 id="t-suite">Vos prochaines étapes</h2>
            <ol className="checklist">
              <li className="checklist__item is-done">
                <span className="checklist__mark" aria-hidden="true">✓</span>
                <div>
                  <h3>Inscription enregistrée</h3>
                  <p>Votre place est réservée. Inutile de vous réinscrire.</p>
                </div>
              </li>
              <li className="checklist__item">
                <span className="checklist__mark" aria-hidden="true">2</span>
                <div>
                  <h3>Bloquez le créneau</h3>
                  <p>Ajoutez le webinaire à votre agenda Outlook ou Google, ou téléchargez l&apos;invitation (.ics).</p>
                </div>
              </li>
              <li className="checklist__item">
                <span className="checklist__mark" aria-hidden="true">3</span>
                <div>
                  <h3>Surveillez votre boîte de réception</h3>
                  <p>
                    Un e-mail de confirmation vous est envoyé dans les minutes qui suivent. Vérifiez vos courriers indésirables et ajoutez
                    l&apos;expéditeur Prestamed à vos contacts.
                  </p>
                </div>
              </li>
              <li className="checklist__item">
                <span className="checklist__mark" aria-hidden="true">4</span>
                <div>
                  <h3>Le jour J</h3>
                  <p>
                    {teamsRegistration
                      ? "Votre lien vous est adressé par Microsoft Teams une fois votre accès finalisé."
                      : "Le lien Microsoft Teams figure dans l'e-mail de confirmation et dans les rappels envoyés la veille et une heure avant."}{" "}
                    Connectez-vous quelques minutes avant le début pour vérifier votre son.
                  </p>
                </div>
              </li>
            </ol>

            {teamsRegistration && (
              <div className="card" style={{ marginTop: 24 }}>
                <h3>Dernière étape : votre accès Teams</h3>
                <p>
                  Cet événement utilise l&apos;inscription Microsoft Teams. Pour recevoir votre lien de connexion personnel, finalisez votre
                  inscription sur la page Teams de l&apos;événement.
                </p>
                <a className="btn" href={event.teams.registrationUrl!} target="_blank" rel="noopener">
                  Finaliser mon accès Teams<span className="sr-only"> (nouvel onglet)</span>
                </a>
              </div>
            )}
          </div>
        </section>

        {/* 3. Programme + préparation */}
        <section className="section section--alt" aria-labelledby="t-programme">
          <div className="container grid grid--2 thanks-grid">
            <div>
              <span className="eyebrow">Au programme</span>
              <h2 id="t-programme">Ce que nous allons voir ensemble</h2>
              <ol className="agenda">
                {event.agenda.map((a) => (
                  <li key={a.title}>
                    <span className="agenda__time">{a.minutes} min</span>
                    <span>
                      <Txt value={a.title} />
                    </span>
                  </li>
                ))}
              </ol>
              {speaker && (
                <p className="thanks-speaker">
                  Animé par <strong><Txt value={speaker.name} /></strong>, <Txt value={speaker.role} />
                </p>
              )}
            </div>
            <div className="card card--elevated">
              <span className="eyebrow">Pour en tirer le meilleur parti</span>
              <h2 className="h3">Préparez en 5 minutes</h2>
              <ul className="ticks">
                <li>Le nombre de sites et de SPSTI avec lesquels vous travaillez.</li>
                <li>La façon dont vous suivez aujourd&apos;hui les visites à organiser (outil, tableur, prestataire…).</li>
                <li>Vos deux ou trois principaux points de blocage.</li>
                <li>Les questions que vous souhaitez poser pendant le temps d&apos;échange.</li>
              </ul>
              <p className="field__hint">
                Merci de ne partager aucune information nominative ou de santé concernant vos salariés, ni à l&apos;écrit ni à l&apos;oral.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Inviter un collègue */}
        <section className="section" aria-labelledby="t-partage">
          <div className="container narrow">
            <span className="eyebrow">Travail en équipe</span>
            <h2 id="t-partage">Invitez un collègue concerné</h2>
            <p>
              Le suivi des visites implique souvent plusieurs personnes : RH, paie, responsables de site. Partagez-leur le lien
              d&apos;inscription ; chacun s&apos;inscrit avec sa propre adresse.
            </p>
            <ShareInvite slug={event.slug} url={shareUrl} title={event.title} />
          </div>
        </section>

        {event.confirmationResource && (
          <section className="section section--alt" aria-labelledby="t-ressource">
            <div className="container narrow">
              <span className="eyebrow">En attendant le webinaire</span>
              <h2 id="t-ressource">Une ressource pour commencer</h2>
              <p>
                <TrackedLink slug={event.slug} metric="resource_click" href={event.confirmationResource.href} download>
                  {event.confirmationResource.title} ({event.confirmationResource.format})
                </TrackedLink>
              </p>
            </div>
          </section>
        )}

        {/* 5. Échange avec Prestamed */}
        <section className="cta-band" aria-labelledby="t-rdv">
          <div className="container narrow">
            <h2 id="t-rdv">Une question sur votre organisation d&apos;ici là ?</h2>
            <p>
              Nos équipes accompagnent les entreprises multisites dans l&apos;organisation administrative du suivi en santé au travail.
              Échangez avec nous, sans engagement.
            </p>
            <div className="btn-row">
              {event.booking.url ? (
                <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn" external>
                  {event.booking.label}
                </TrackedLink>
              ) : (
                showDev && <p className="ph">[À COMPLÉTER – lien de prise de rendez-vous (booking.url)]</p>
              )}
            </div>
          </div>
        </section>

        {/* 6. Questions fréquentes */}
        {event.faq.length > 0 && (
          <section className="section" aria-labelledby="t-faq">
            <div className="container narrow">
              <span className="eyebrow">Questions fréquentes</span>
              <h2 id="t-faq">Avant le webinaire</h2>
              <div className="faq">
                {event.faq.map((f) => (
                  <details key={f.question}>
                    <summary>{f.question}</summary>
                    <div>
                      <p>
                        <Txt value={f.answer} />
                      </p>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
