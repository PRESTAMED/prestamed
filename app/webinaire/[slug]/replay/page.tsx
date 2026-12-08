import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent } from "@/config";
import { site } from "@/config/site";
import type { WebinarEvent } from "@/config/types";
import { eventPhase, eventStart, formatChapterTime, formatDateFr, formatDuration } from "@/lib/datetime";
import { appEnv } from "@/lib/env";
import { isPlaceholder, isPublishable } from "@/lib/publication";
import { checkReplayToken } from "@/lib/signing";
import { safeEmbedUrl } from "@/lib/embed";
import { eventPath } from "@/server/links";
import { currentRegistration } from "@/server/session";
import { PreviewBanner, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { ReplayPlayer } from "@/components/ReplayPlayer";
import { TrackView, TrackedLink } from "@/components/Tracking";
import { Txt } from "@/components/Txt";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

function indexable(event: WebinarEvent) {
  return appEnv() === "production" && event.replay.access === "public" && event.replay.indexable && isPublishable(event).ok;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getEvent((await params).slug);
  if (!event) return {};
  const ok = indexable(event);
  return { title: `Replay – ${event.title}`, robots: { index: ok, follow: ok } };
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

const LockIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 2a5 5 0 00-5 5v3H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 8V7a3 3 0 016 0v3z"
      fill="currentColor"
    />
  </svg>
);

const PlayIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
);

export default async function ReplayPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const event = getEvent(slug);
  if (!event) notFound();

  const replay = event.replay;
  const registration = await currentRegistration(event);
  const tokenOk = checkReplayToken(typeof sp.acces === "string" ? sp.acces : undefined, event.slug);
  const hasAccess = replay.access === "public" || !!registration || tokenOk;
  const available = replay.status === "available" && replay.diffusionAuthorized;
  const withdrawn = replay.status === "withdrawn";
  const phase = eventPhase(event);
  const start = eventStart(event);
  const showDev = appEnv() !== "production";
  const firstName = registration?.firstName ?? null;
  const speaker = event.speakers[0];
  const until = replay.availableUntil ? new Date(replay.availableUntil) : null;
  const showContent = hasAccess && available;

  // --- Titre du bandeau selon l'état ---
  let eyebrow = "Replay";
  let heading: React.ReactNode;
  let lead: React.ReactNode;
  if (!hasAccess) {
    eyebrow = "Replay réservé";
    heading = "Ce replay est réservé aux personnes inscrites";
    lead = (
      <>
        Le replay du webinaire <strong>« <Txt value={event.title} /> »</strong> est accessible depuis le lien reçu par e-mail ou depuis
        l&apos;appareil utilisé pour l&apos;inscription.
      </>
    );
  } else if (withdrawn) {
    heading = "Ce replay n'est plus disponible";
    lead = <>La diffusion de l&apos;enregistrement « <Txt value={event.title} /> » a pris fin.</>;
  } else if (!available) {
    eyebrow = "Replay en préparation";
    heading = firstName ? <>{firstName}, le replay arrive bientôt</> : "Le replay arrive bientôt";
    lead = (
      <>
        {phase === "ended"
          ? "L'enregistrement du webinaire est en cours de préparation."
          : "Le replay sera proposé après la diffusion du webinaire."}{" "}
        <strong>« <Txt value={event.title} /> »</strong>
      </>
    );
  } else {
    heading = firstName ? <>{firstName}, voici votre replay</> : "Regardez le replay du webinaire";
    lead = (
      <>
        <strong>« <Txt value={event.title} /> »</strong>. Regardez-le à votre rythme, puis passez à l&apos;action avec les ressources
        ci-dessous.
      </>
    );
  }

  return (
    <>
      <PreviewBanner event={event} />
      <SiteHeader />
      <main id="contenu">
        {/* 1. Bandeau */}
        <section className="hero hero--replay" aria-labelledby="titre">
          <div className="container">
            <span className={`status-icon${!hasAccess || withdrawn ? " status-icon--neutral" : ""}`} aria-hidden="true">
              {!hasAccess ? <LockIcon /> : <PlayIcon />}
            </span>
            <span className="eyebrow">{eyebrow}</span>
            <h1 id="titre">{heading}</h1>
            <p className="hero__lead">{lead}</p>
            {hasAccess && !withdrawn && (
              <ul className="meta-list meta-list--4" aria-label="Informations sur l'enregistrement">
                <li>
                  <span className="meta-label">Diffusé le</span>
                  <span className="meta-value">
                    {start ? formatDateFr(start) : "—"}{" "}
                    {!event.schedule.validated && showDev && <span className="badge badge--warning">Provisoire</span>}
                  </span>
                </li>
                <li>
                  <span className="meta-label">Durée</span>
                  <span className="meta-value">{formatDuration(replay.durationMinutes ?? event.schedule.durationMinutes)}</span>
                </li>
                <li>
                  <span className="meta-label">Format</span>
                  <span className="meta-value">Vidéo à la demande</span>
                </li>
                <li>
                  <span className="meta-label">Accès</span>
                  <span className="meta-value">
                    {replay.access === "public" ? "Libre" : "Réservé aux inscrits"}
                    {until && <> · jusqu&apos;au {formatDateFr(until)}</>}
                  </span>
                </li>
              </ul>
            )}
          </div>
        </section>

        {/* 2. Corps selon l'état */}
        {!hasAccess && (
          <section className="section">
            <div className="container">
              <div className="grid grid--2">
                <div className="card card--elevated">
                  <span className="card__num" aria-hidden="true">1</span>
                  <h2 className="h3">Vous êtes inscrit ?</h2>
                  <p>
                    Utilisez le lien « Regarder le replay » de l&apos;e-mail reçu après le webinaire, ou ouvrez cette page depuis le navigateur
                    utilisé pour votre inscription.
                  </p>
                  <p className="field__hint">Votre lien a peut-être expiré : contactez-nous pour en recevoir un nouveau.</p>
                </div>
                <div className="card card--elevated">
                  <span className="card__num" aria-hidden="true">2</span>
                  <h2 className="h3">{phase !== "ended" ? "Pas encore inscrit ?" : "Vous n'étiez pas inscrit ?"}</h2>
                  {phase !== "ended" && event.registration.open ? (
                    <>
                      <p>Inscrivez-vous au webinaire : le replay vous sera accessible après la diffusion.</p>
                      <Link className="btn" href={`${eventPath(event)}#inscription`}>
                        M&apos;inscrire au webinaire
                      </Link>
                    </>
                  ) : (
                    <>
                      <p>Notre équipe peut vous présenter les points clés de ce webinaire lors d&apos;un échange.</p>
                      <a className="btn btn--secondary" href={site.contactBooking.href} target="_blank" rel="noopener">
                        {site.contactBooking.label}
                        <span className="sr-only"> (nouvel onglet)</span>
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {hasAccess && withdrawn && (
          <section className="section">
            <div className="container narrow">
              <p>Pour toute question sur le contenu de ce webinaire, notre équipe reste à votre disposition.</p>
              <a className="btn" href={site.contactBooking.href} target="_blank" rel="noopener">
                {site.contactBooking.label}
                <span className="sr-only"> (nouvel onglet)</span>
              </a>
            </div>
          </section>
        )}

        {hasAccess && !withdrawn && (
          <section className="section" aria-label="Vidéo du replay">
            <div className="container replay-layout">
              <div>
                {showContent ? (
                  <>
                    <TrackView slug={event.slug} name="replay_view" />
                    <ReplayPlayer
                      slug={event.slug}
                      title={event.title}
                      embedUrl={safeEmbedUrl(replay.embedUrl)}
                      provider={replay.provider}
                      testPlaceholder={!!event.testFixture}
                    />
                  </>
                ) : (
                  <div className="player player__pending">
                    <div className="player__facade">
                      <strong>Le replay n&apos;est pas encore disponible</strong>
                      <p>
                        {replay.notifyRegistrants
                          ? "Les personnes inscrites seront prévenues par e-mail dès sa mise en ligne."
                          : "Revenez sur cette page après la diffusion du webinaire."}
                      </p>
                    </div>
                  </div>
                )}
                <p className="field__hint replay-note">
                  {replay.access === "public"
                    ? "Vous pouvez partager cette page avec vos collègues."
                    : "Ce replay est réservé aux personnes inscrites : merci de ne pas transférer votre lien d'accès."}
                </p>
              </div>

              <aside className="card replay-side" aria-labelledby="t-chapitres">
                <h2 id="t-chapitres" className="h3">
                  {showContent && replay.chapters.length > 0 ? "Chapitres" : "Au programme"}
                </h2>
                {showContent && replay.chapters.length > 0 ? (
                  <ol className="chapters">
                    {replay.chapters.map((c) => (
                      <li key={c.at}>
                        <time>{formatChapterTime(c.at)}</time>
                        <span>{c.title}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <ol className="chapters">
                    {event.agenda.map((a) => (
                      <li key={a.title}>
                        <time>{a.minutes} min</time>
                        <span>
                          <Txt value={a.title} />
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                {speaker && (
                  <div className="replay-speaker">
                    <span className="speaker__avatar" aria-hidden="true">
                      {initials(speaker.name)}
                    </span>
                    <p>
                      <strong>
                        <Txt value={speaker.name} />
                      </strong>
                      <br />
                      <span className="field__hint">
                        <Txt value={speaker.role} />
                      </span>
                    </p>
                  </div>
                )}
                {event.booking.url && (
                  <div className="booking-box">
                    <p>
                      <strong>Appliquer la méthode chez vous ?</strong> Échangez 30 minutes avec notre équipe, sans engagement.
                    </p>
                    <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn btn--block" external>
                      {event.booking.label}
                      <span className="sr-only"> (nouvel onglet)</span>
                    </TrackedLink>
                  </div>
                )}
              </aside>
            </div>
          </section>
        )}

        {showContent && (
          <section className="section section--alt" aria-labelledby="t-retenir">
            <div className="container grid grid--2 thanks-grid">
              <div>
                <span className="eyebrow">L&apos;essentiel</span>
                <h2 id="t-retenir">À retenir</h2>
                {replay.summary.length > 0 ? (
                  <ul className="ticks">
                    {replay.summary.map((s) => (
                      <li key={s}>
                        <Txt value={s} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  showDev && <p className="ph">[À COMPLÉTER – points clés validés du webinaire (replay.summary)]</p>
                )}
              </div>
              <div className="card card--elevated">
                <span className="eyebrow">Pour aller plus loin</span>
                <h2 className="h3">Ressources à télécharger</h2>
                {replay.resources.length > 0 ? (
                  <ul className="resource-list">
                    {replay.resources.map((r) => (
                      <li key={r.href}>
                        <TrackedLink slug={event.slug} metric="resource_click" href={r.href} download={r.href.startsWith("/")}>
                          <span>
                            <strong>{r.title}</strong>
                            {r.description && <span className="field__hint"> — {r.description}</span>}
                          </span>
                          <span className="badge">{r.format}</span>
                        </TrackedLink>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Aucune ressource n&apos;est associée à ce replay pour le moment.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 3. Passer à l'action (sans promesse ni chiffre) */}
        {hasAccess && !withdrawn && (
          <section className="section" aria-labelledby="t-action">
            <div className="container">
              <span className="eyebrow">Et maintenant ?</span>
              <h2 id="t-action">Passez de la méthode à votre organisation</h2>
              <ol className="checklist checklist--3">
                <li className="checklist__item">
                  <span className="checklist__mark" aria-hidden="true">1</span>
                  <div>
                    <h3>Faites le point site par site</h3>
                    <p>Listez vos établissements, les SPSTI concernés et la façon dont les visites sont suivies aujourd&apos;hui.</p>
                  </div>
                </li>
                <li className="checklist__item">
                  <span className="checklist__mark" aria-hidden="true">2</span>
                  <div>
                    <h3>Repérez vos points de friction</h3>
                    <p>Relances, convocations, échanges avec les SPSTI, historique : notez ce qui vous prend le plus de temps.</p>
                  </div>
                </li>
                <li className="checklist__item">
                  <span className="checklist__mark" aria-hidden="true">3</span>
                  <div>
                    <h3>Échangez avec Prestamed</h3>
                    <p>Présentez-nous votre organisation : nous regardons ensemble ce qui peut être simplifié, sans engagement.</p>
                    {event.booking.url && (
                      <p className="checklist__link">
                        <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} external>
                          {event.booking.label} →<span className="sr-only"> (nouvel onglet)</span>
                        </TrackedLink>
                      </p>
                    )}
                  </div>
                </li>
              </ol>
              <p className="field__hint" style={{ marginTop: 16 }}>
                Pour ces échanges, aucune information nominative ou de santé concernant vos salariés n&apos;est nécessaire.
              </p>
            </div>
          </section>
        )}

        {/* 4. Rendez-vous */}
        <section className="cta-band" aria-labelledby="t-rdv">
          <div className="container narrow">
            <h2 id="t-rdv">Un projet de coordination multisite ?</h2>
            <p>Échangez avec l&apos;équipe Prestamed sur l&apos;organisation du suivi médical de vos salariés.</p>
            <div className="btn-row">
              {event.booking.url ? (
                <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn" external>
                  {event.booking.label}
                  <span className="sr-only"> (nouvel onglet)</span>
                </TrackedLink>
              ) : (
                showDev && <p className="ph">[À COMPLÉTER – lien de rendez-vous validé (booking.url) : bouton « {event.booking.label} » masqué]</p>
              )}
            </div>
          </div>
        </section>

        {/* 5. FAQ replay */}
        {hasAccess && !withdrawn && (
          <section className="section" aria-labelledby="t-faq">
            <div className="container narrow">
              <span className="eyebrow">Questions fréquentes</span>
              <h2 id="t-faq">À propos du replay</h2>
              <div className="faq">
                <details>
                  <summary>Combien de temps le replay reste-t-il disponible ?</summary>
                  <div>
                    <p>
                      {until ? (
                        <>Le replay est disponible jusqu&apos;au {formatDateFr(until)}.</>
                      ) : (
                        <Txt value="[À COMPLÉTER – durée de mise à disposition du replay (replay.availableUntil)]" />
                      )}
                    </p>
                  </div>
                </details>
                <details>
                  <summary>Puis-je partager le replay ?</summary>
                  <div>
                    <p>
                      {replay.access === "public"
                        ? "Oui, cette page peut être partagée librement."
                        : "Le replay est réservé aux personnes inscrites. Vos collègues peuvent s'inscrire aux prochains webinaires Prestamed ou nous contacter."}
                    </p>
                  </div>
                </details>
                <details>
                  <summary>La vidéo ne se lance pas, que faire ?</summary>
                  <div>
                    <p>
                      Le lecteur est hébergé par un service externe : vérifiez que votre réseau d&apos;entreprise autorise son accès, ou essayez
                      depuis un autre navigateur. En cas de difficulté,{" "}
                      <a href={site.contactBooking.href} target="_blank" rel="noopener">
                        réservez un échange avec notre équipe<span className="sr-only"> (nouvel onglet)</span>
                      </a>
                      .
                    </p>
                  </div>
                </details>
                <details>
                  <summary>Puis-je poser une question après avoir regardé le replay ?</summary>
                  <div>
                    <p>
                      Oui : contactez notre équipe. Merci de ne transmettre aucune information nominative ou de santé concernant vos salariés.
                    </p>
                  </div>
                </details>
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
