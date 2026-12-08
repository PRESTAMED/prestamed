"use client";

import { useEffect, useState } from "react";

type Parts = { d: number; h: number; m: number; s: number } | "started" | null;

function compute(target: number): Parts {
  const diff = target - Date.now();
  if (diff <= 0) return "started";
  const s = Math.floor(diff / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** Compte à rebours jusqu'au début du webinaire (affiché après hydratation pour éviter tout écart serveur/client). */
export function Countdown({ startsAt }: { startsAt: string }) {
  const target = new Date(startsAt).getTime();
  const [parts, setParts] = useState<Parts>(null);

  useEffect(() => {
    const tick = () => setParts(compute(target));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [target]);

  if (parts === "started") {
    return <p className="countdown__started">Le webinaire a commencé : votre lien de connexion se trouve dans votre e-mail de confirmation.</p>;
  }
  const cells: [string, number | null][] = [
    ["jours", parts ? parts.d : null],
    ["heures", parts ? parts.h : null],
    ["minutes", parts ? parts.m : null],
    ["secondes", parts ? parts.s : null],
  ];
  return (
    <div className="countdown" role="timer" aria-label="Temps restant avant le début du webinaire" aria-live="off">
      {cells.map(([label, v]) => (
        <div className="countdown__cell" key={label}>
          <span className="countdown__num">{v === null ? "–" : String(v).padStart(2, "0")}</span>
          <span className="countdown__label">{label}</span>
        </div>
      ))}
    </div>
  );
}
