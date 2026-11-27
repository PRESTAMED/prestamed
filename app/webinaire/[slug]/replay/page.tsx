import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent } from "@/config";
import type { WebinarEvent } from "@/config/types";
import { eventPhase, formatChapterTime, formatDuration } from "@/lib/datetime";
import { appEnv } from "@/lib/env";
import { isPublishable } from "@/lib/publication";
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
  const phase = eventPhase(event);

  let body: React.ReactNode;
  if (!hasAccess) {
    body = (
      <div className="card">
        <h2>Replay réservé aux inscrits</h2>
        <p>
          Le replay de ce webinaire est accessible aux personnes inscrites, depuis le lien reçu par e-mail ou depuis l&apos;appareil utilisé
          pour l&apos;inscription.
        </p>
        {phase !== "ended" ? (
          <Link className="btn" href={`${eventPath(event)}#inscription`}>
            M&apos;inscrire au webinaire
          </Link>
        ) : (
          <p className="field__hint">Votre lien a peut-être expiré : contactez-nous pour en recevoir un nouveau.</p>
        )}
      </div>
    );
  } else if (replay.status === "withdrawn") {
    body = (
      <div className="card">
        <h2>Ce replay n&apos;est plus disponible</h2>
        <p>La diffusion de cet enregistrement a pris fin.</p>
      </div>
    );
  } else if (!available) {
    body = (
      <div className="player player__pending">
        <div className="player__facade">
          <strong>Le replay n&apos;est pas encore disponible</strong>
          <p>
            {phase === "ended"
              ? "L'enregistrement est en cours de préparation."
              : "Le replay sera proposé après la diffusion du webinaire."}{" "}
            {replay.notifyRegistrants ? "Les personnes inscrites seront prévenues par e-mail dès sa mise en ligne." : ""}
          </p>
        </div>
      </div>
    );
  } else {
    body = (
      <>
        <TrackView slug={event.slug} name="replay_view" />
        <ReplayPlayer
          slug={event.slug}
          title={event.title}
          embedUrl={safeEmbedUrl(replay.embedUrl)}
          provider={replay.provider}
          testPlaceholder={!!event.testFixture}
        />
        {replay.durationMinutes && <p className="field__hint">Durée : {formatDuration(replay.durationMinutes)}</p>}

        <div className="grid grid--2" style={{ marginTop: 32 }}>
          {replay.summary.length > 0 && (
            <section className="card" aria-labelledby="t-synthese">
              <h2 id="t-synthese">À retenir</h2>
              <ul>
                {replay.summary.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </section>
          )}
          {replay.chapters.length > 0 && (
            <section className="card" aria-labelledby="t-chapitres">
              <h2 id="t-chapitres">Chapitres</h2>
              <ol className="chapters">
                {replay.chapters.map((c) => (
                  <li key={c.at}>
                    <time>{formatChapterTime(c.at)}</time>
                    <span>{c.title}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {replay.resources.length > 0 && (
          <section aria-labelledby="t-ressources" style={{ marginTop: 32 }}>
            <h2 id="t-ressources">Ressources à télécharger</h2>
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
          </section>
        )}
      </>
    );
  }

  return (
    <>
      <PreviewBanner event={event} />
      <SiteHeader />
      <main id="contenu">
        <section className="hero" aria-labelledby="titre">
          <div className="container narrow">
            <span className="eyebrow">Replay</span>
            <h1 id="titre">Regardez le replay du webinaire</h1>
            <p className="hero__lead">
              <Txt value={event.title} />
            </p>
          </div>
        </section>
        <section className="section">
          <div className="container narrow">{body}</div>
        </section>
        <section className="cta-band" aria-labelledby="t-rdv">
          <div className="container narrow">
            <h2 id="t-rdv">Un projet de coordination multisite ?</h2>
            <p>Échangez avec l&apos;équipe Prestamed sur l&apos;organisation du suivi médical de vos salariés.</p>
            {event.booking.url ? (
              <TrackedLink slug={event.slug} metric="booking_click" href={event.booking.url} className="btn" external>
                {event.booking.label}
                <span className="sr-only"> (nouvel onglet)</span>
              </TrackedLink>
            ) : appEnv() !== "production" ? (
              <p className="ph">[À COMPLÉTER – lien de rendez-vous validé (booking.url) : bouton « {event.booking.label} » masqué]</p>
            ) : null}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
