"use client";

import { useState } from "react";
import { track } from "./track";

/**
 * Invitation d'un collègue : seul le lien public de la page d'inscription est partagé.
 * Aucune donnée de la personne inscrite n'est ajoutée au lien ni au message.
 */
export function ShareInvite({ slug, url, title }: { slug: string; url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const subject = `Webinaire Prestamed : ${title}`;
  const body = `Bonjour,\n\nCe webinaire pourrait t'intéresser : « ${title} ».\nInscription : ${url}\n`;
  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      track(slug, "share_copy");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="share-box">
      <label className="sr-only" htmlFor="share-url">
        Lien d&apos;inscription à partager
      </label>
      <input id="share-url" className="share-box__url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      <div className="btn-row">
        <button type="button" className="btn" onClick={copy}>
          {copied ? "Lien copié" : "Copier le lien"}
        </button>
        <a className="btn btn--secondary" href={mailto} onClick={() => track(slug, "share_email")}>
          Inviter par e-mail
        </a>
      </div>
      <p className="field__hint" role="status" aria-live="polite">
        {copied ? "Le lien d'inscription a été copié dans le presse-papiers." : ""}
      </p>
    </div>
  );
}
