import Link from "next/link";
import { site } from "@/config/site";
import type { WebinarEvent } from "@/config/types";
import { appEnv } from "@/lib/env";
import { isPublishable } from "@/lib/publication";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        {/* Wordmark texte provisoire : remplacer par le logo officiel autorisé. */}
        <a className="wordmark" href={site.websiteUrl} aria-label="Prestamed – site officiel (nouvel onglet)" target="_blank" rel="noopener">
          PRESTAMED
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
