"use client";

import { track } from "./track";

export function CalendarButtons(props: { slug: string; icsHref: string; googleHref: string; outlookHref: string }) {
  return (
    <div className="btn-row" role="group" aria-label="Ajouter le webinaire à votre agenda">
      <a className="btn" href={props.icsHref} download onClick={() => track(props.slug, "calendar_click_ics")}>
        Télécharger l’invitation (.ics)
      </a>
      <a className="btn btn--secondary" href={props.outlookHref} target="_blank" rel="noopener" onClick={() => track(props.slug, "calendar_click_outlook")}>
        Outlook<span className="sr-only"> (nouvel onglet)</span>
      </a>
      <a className="btn btn--secondary" href={props.googleHref} target="_blank" rel="noopener" onClick={() => track(props.slug, "calendar_click_google")}>
        Google Agenda<span className="sr-only"> (nouvel onglet)</span>
      </a>
    </div>
  );
}
