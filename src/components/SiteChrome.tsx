import Link from "next/link";
import { site } from "@/config/site";
import type { WebinarEvent } from "@/config/types";
import { appEnv } from "@/lib/env";
import { isPublishable } from "@/lib/publication";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="topbar">
        Vous souhaitez échanger avec nous ?{" "}
        <a href={site.contactBooking.href} target="_blank" rel="noopener">
          {site.contactBooking.label}
          <span className="sr-only"> (nouvel onglet)</span>
        </a>
      </div>
      <div className="container site-header__inner">
        <a className="logo-link" href={site.websiteUrl} target="_blank" rel="noopener">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.logo.src} alt={`${site.logo.alt} (site officiel, nouvel onglet)`} width={site.logo.width} height={site.logo.height} />
        </a>
        <span className="site-header__tag">Webinaires</span>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <ul className="site-footer__links">
          <li>
            <Link href="/mentions-legales">Mentions légales et confidentialité</Link>
          </li>
          <li>
            <a href={site.websiteUrl} target="_blank" rel="noopener">
              prestamed.fr
            </a>
          </li>
        </ul>
        <p>© {new Date().getFullYear()} Prestamed. Coordination et suivi administratif de la santé au travail.</p>
      </div>
    </footer>
  );
}

/** Bandeau visible hors production, listant ce qui empêche la publication. */
export function PreviewBanner({ event }: { event?: WebinarEvent }) {
  if (appEnv() === "production") return null;
  const check = event ? isPublishable(event) : null;
  return (
    <div className="preview-banner" role="note">
      <div className="container">
        {event?.testFixture ? (
          <strong>Jeu de recette — cet événement fictif n&apos;existe pas en production.</strong>
        ) : check && !check.ok ? (
          <details>
            <summary>
              Préversion ({appEnv()}) — contenu non publiable en l&apos;état : {check.reasons.length} point(s) à valider
            </summary>
            <ul>
              {check.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </details>
        ) : (
          <strong>Préversion ({appEnv()}) — design tokens provisoires.</strong>
        )}
      </div>
    </div>
  );
}
