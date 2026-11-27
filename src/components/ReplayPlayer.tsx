"use client";

import { useState } from "react";
import { track } from "./track";

const PROVIDER_LABEL: Record<string, string> = { vimeo: "Vimeo", "youtube-nocookie": "YouTube (mode confidentialité renforcée)" };

/**
 * Lecteur « à la demande » : l'iframe de l'hébergeur n'est chargée qu'après un clic,
 * pour ne déposer aucun traceur tiers avant l'action de l'utilisateur.
 */
export function ReplayPlayer(props: { slug: string; title: string; embedUrl: string | null; provider: string | null; testPlaceholder: boolean }) {
  const [loaded, setLoaded] = useState(false);

  if (!props.embedUrl) {
    return (
      <div className="player">
        <div className="player__facade">
          <strong>{props.testPlaceholder ? "Emplacement vidéo de recette" : "Vidéo en cours de mise en ligne"}</strong>
          <p>{props.testPlaceholder ? "Aucun enregistrement réel n'est diffusé dans le jeu de recette." : "Merci de revenir un peu plus tard."}</p>
        </div>
      </div>
    );
  }

  if (loaded) {
    return (
      <div className="player">
        <iframe
          src={props.embedUrl}
          title={`Replay : ${props.title}`}
          allow="fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className="player">
      <div className="player__facade">
        <button
          type="button"
          className="player__play"
          onClick={() => {
            setLoaded(true);
            track(props.slug, "replay_play");
          }}
          aria-label={`Lancer la vidéo du replay : ${props.title}`}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        </button>
        <p>
          La vidéo est hébergée par {PROVIDER_LABEL[props.provider ?? ""] ?? "un hébergeur externe"}. En la lançant, vous acceptez le chargement du
          lecteur de cet hébergeur.
        </p>
      </div>
    </div>
  );
}
