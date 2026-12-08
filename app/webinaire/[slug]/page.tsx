import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent } from "@/config";
import { site } from "@/config/site";
import { eventPhase, formatDateFr, formatDuration, formatTimeFr, eventStart } from "@/lib/datetime";
import { appEnv } from "@/lib/env";
import { isPlaceholder, isPublishable } from "@/lib/publication";
import { createFormToken } from "@/lib/signing";
import { FUNCTION_OPTIONS, sanitizeUtm } from "@/lib/validation";
import { MESSAGES } from "@/server/registration";
import { replayPath } from "@/server/links";
import { RegistrationForm } from "@/components/RegistrationForm";
import { PreviewBanner, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { TrackView, TrackedLink } from "@/components/Tracking";
import { Txt } from "@/components/Txt";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getEvent((await params).slug);
  if (!event) return {};
  const publishable = isPublishable(event).ok;
  return {
    title: event.title,
    description: event.subtitle,
    robots: { index: publishable && appEnv() === "production", follow: true },
    openGraph: { title: event.title, description: event.subtitle, type: "website", locale: "fr_FR" },
  };
}

function initials(name: string) {
  if (isPlaceholder(name)) return "?";
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function OptInPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const event = getEvent(slug);
  if (!event) notFound();

  const phase = eventPhase(event);
  const start = eventStart(event);
  const registrationOpen = event.registration.open && phase !== "ended";
  const errorCode = typeof sp.erreur === "string" ? sp.erreur : null;
  const initialError = errorCode ? (MESSAGES[errorCode as keyof typeof MESSAGES] ?? MESSAGES.unavailable) : null;
  const action = `/api/webinaires/${event.slug}/inscriptions`;
  const showDev = appEnv() !== "production";
  const provisionalDate = !event.schedule.validated;

  return (
    <>
      <PreviewBanner event={event} />
      <SiteHeader />
      <TrackView slug={event.slug} name="optin_view" />
      <main id="contenu">
        {/* HERO */}
        <section className="hero" aria-labelledby="titre">
          <div className="container hero__grid">
            <div>
              <span className="eyebrow">Webinaire pour les équipes RH</span>
              <h1 id="titre">
                <Txt value={event.title} />
              </h1>
              <p className="hero__lead">
                <Txt value={event.subtitle} />
              </p>
              <p className="hero__benefit">
                <Txt value={event.heroBenefit} />
              </p>
              <ul className="meta-list" aria-label="Informations pratiques">
                <li>
                  <span className="meta-label">Date</span>
                  <span className="meta-value">
                    {start ? formatDateFr(start) : <span className="ph">[À COMPLÉTER – date]</span>}{" "}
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
              {event.speakers[0] && (
                <p>
                  Avec <strong><Txt value={event.speakers[0].name} /></strong>, <Txt value={event.speakers[0].role} />
                </p>
              )}
              {event.booking.url && (
                <div className="booking-box booking-box--dark">
                  <p>
                    <strong>Vous préférez un échange direct ?</strong> Parlez de votre organisation avec un conseiller Prestamed, sans engagement.
                  </p>
                  <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn btn--cyan" external>
                    {event.booking.label}
                    <span className="sr-only"> (nouvel onglet)</span>
                  </TrackedLink>
                </div>
              )}
            </div>

            <div id="inscription" className="form-card" aria-labelledby="titre-form">
              {registrationOpen ? (
                <>
                  <h2 id="titre-form">Réservez votre place</h2>
                  <RegistrationForm
                    slug={event.slug}
                    action={action}
                    formToken={createFormToken(event.slug)}
                    functionOptions={FUNCTION_OPTIONS}
                    privacyText={site.privacyNotice.text}
                    privacyPolicyUrl={site.legal.privacyPolicyUrl}
                    marketingLabel={site.marketingConsent.label}
                    utm={event.registration.storeUtm ? (sanitizeUtm(sp) as Record<string, string>) : {}}
                    initialError={initialError}
                  />
                </>
              ) : (
                <>
                  <h2 id="titre-form">Les inscriptions sont closes</h2>
                  {phase === "ended" ? (
                    <>
                      <p>Ce webinaire a déjà eu lieu.</p>
                      <Link className="btn btn--block" href={replayPath(event)}>
                        Accéder à la page du replay
                      </Link>
                    </>
                  ) : (
                    <p>Les inscriptions ne sont pas ouvertes pour le moment.</p>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* DIFFICULTÉS */}
        {event.painPoints.length > 0 && (
          <section className="section" aria-labelledby="t-difficultes">
            <div className="container">
              <span className="eyebrow">Vos enjeux</span>
              <h2 id="t-difficultes">Le suivi médical multisite, un casse-tête administratif</h2>
              <p className="section__intro">{event.audience}</p>
              <div className="grid grid--2">
                {event.painPoints.map((p) => (
                  <div className="card" key={p.title}>
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* BÉNÉFICES */}
        {event.benefits.length > 0 && (
          <section className="section section--alt" aria-labelledby="t-benefices">
            <div className="container">
              <span className="eyebrow">Ce que vous allez apprendre</span>
              <h2 id="t-benefices">{event.benefits.length} points concrets à appliquer dans votre organisation</h2>
              <div className="grid grid--3">
                {event.benefits.map((b, i) => (
                  <div className="card card--elevated" key={b.title}>
                    <span className="card__num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <h3>{b.title}</h3>
                    <p>{b.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* DÉROULÉ */}
        <section className="section" aria-labelledby="t-deroule">
          <div className="container">
            <span className="eyebrow">Programme</span>
            <h2 id="t-deroule">Déroulé de la session</h2>
            <ol className="agenda">
              {event.agenda.map((a) => (
                <li key={a.title}>
                  <span className="agenda__time">{a.minutes ? `${a.minutes} min` : "—"}</span>
                  <span>
                    <strong>{a.title}</strong>
                    {a.description && <span className="field__hint">{a.description}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* INTERVENANTS */}
        {event.speakers.length > 0 && (
          <section className="section section--alt" aria-labelledby="t-intervenants">
            <div className="container">
              <span className="eyebrow">Intervenants</span>
              <h2 id="t-intervenants">{event.speakers.length > 1 ? "Vos intervenants" : "Votre intervenant"}</h2>
              <div className="grid grid--2">
                {event.speakers.map((s) => (
                  <div className="card speaker" key={s.name}>
                    <div className="speaker__avatar" aria-hidden="true">
                      {s.photo && s.validated ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.photo} alt="" width={64} height={64} />
                      ) : (
                        initials(s.name)
                      )}
                    </div>
                    <div>
                      <h3>
                        <Txt value={s.name} />
                      </h3>
                      <p className="speaker__role">
                        <Txt value={s.role} />
                      </p>
                      <p>
                        <Txt value={s.bio} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* PREUVES — uniquement si autorisées */}
        {event.proofs.length > 0 ? (
          <section className="section" aria-labelledby="t-preuves">
            <div className="container">
              <h2 id="t-preuves">Ils nous font confiance</h2>
              <div className="grid grid--3">
                {event.proofs.map((p) => (
                  <figure className="card" key={p.authorizationRef}>
                    <blockquote>{p.text}</blockquote>
                    <figcaption className="field__hint">{p.source}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : (
          showDev && (
            <section className="section" aria-label="Preuves sociales (préversion)">
              <div className="container">
                <p className="ph">
                  [Section « preuves » masquée : aucun témoignage, logo ou chiffre autorisé n&apos;est renseigné dans la configuration.]
                </p>
              </div>
            </section>
          )
        )}

        {/* FAQ */}
        {event.faq.length > 0 && (
          <section className="section section--alt" aria-labelledby="t-faq">
            <div className="container">
              <span className="eyebrow">Questions fréquentes</span>
              <h2 id="t-faq">Vos questions</h2>
              <div className="faq">
                {event.faq.map((f) => (
                  <details key={f.question}>
                    <summary>{f.question}</summary>
                    <div>
                      <Txt value={f.answer} />
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* RAPPEL CTA */}
        {registrationOpen && (
          <section className="cta-band" aria-labelledby="t-cta">
            <div className="container narrow">
              <h2 id="t-cta">
                <Txt value={event.title} />
              </h2>
              <p>
                {start ? `${formatDateFr(start)} à ${formatTimeFr(start)} (heure de Paris)` : "Date communiquée prochainement"} ·{" "}
                {formatDuration(event.schedule.durationMinutes)} · {event.format}
              </p>
              <a className="btn" href="#inscription">
                Je m’inscris au webinaire
              </a>
              {event.booking.url && (
                <p className="cta-band__alt">
                  Vous ne pouvez pas assister au webinaire ou souhaitez parler de votre situation dès maintenant ?{" "}
                  <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} external>
                    {event.booking.label}
                    <span className="sr-only"> (nouvel onglet)</span>
                  </TrackedLink>
                </p>
              )}
            </div>
          </section>
        )}
      </main>
      {registrationOpen && (
        <div className="mobile-cta">
          <a className="btn btn--block" href="#inscription">
            Je m’inscris au webinaire
          </a>
        </div>
      )}
      <SiteFooter />
    </>
  );
}
