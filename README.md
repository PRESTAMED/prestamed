# Prestamed — tunnel webinaires

Tunnel réutilisable : **opt-in → confirmation → replay → rendez-vous commercial**, pour les webinaires Prestamed destinés aux DRH, RRH, responsables de l'administration du personnel et décideurs multisites.

> **Statut : V1 locale, données fictives.** Rien n'est déployé, aucun compte réel n'est connecté, aucun e-mail réel n'est envoyé.
> Les design tokens, les textes juridiques, l'intervenant et la date sont **provisoires** et signalés comme tels à l'écran.

## Démarrage local

```bash
npm install
```

```bash
cp .env.example .env.local   # puis renseigner au minimum APP_ENV=development
```

```bash
npm run dev                  # http://localhost:3000
```

Sans configuration, l'application utilise le stockage fichier local (`.data/dev`) et le mode Brevo **mock** : les e-mails sont écrits dans `.data/dev/mails/` au lieu d'être envoyés.

| Route | Rôle |
|---|---|
| `/webinaire/[slug]` | Page opt-in (formulaire d'inscription) |
| `/webinaire/[slug]/confirmation` | Confirmation, uniquement si l'inscription est réellement enregistrée (cookie signé) |
| `/webinaire/[slug]/replay` | Replay : état d'attente, accès réservé ou public, lecteur, chapitres, ressources, rendez-vous |
| `/api/webinaires/[slug]/inscriptions` | API d'inscription (JSON ou formulaire natif sans JavaScript) |
| `/api/webinaires/[slug]/calendrier` | Fichier `.ics` |
| `/api/cron/outbox` | Traitement des e-mails, du replay et de la conservation (Vercel Cron, protégé par `CRON_SECRET`) |
| `/api/mesure` | Compteurs d'audience agrégés et anonymes |

Webinaire d'exemple : `/webinaire/simplifier-suivi-visites-medicales-multisite`.
Jeu de recette (hors production) : `/webinaire/recette-replay-disponible/replay`.

## Commandes

| Commande | Effet |
|---|---|
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Tests unitaires (Vitest) |
| `npm run build` | Build de production Next.js |
| `npm run test:e2e` | Tests de bout en bout Playwright + axe (desktop et mobile), après `build` |
| `npm run check:secrets` | Recherche de secrets dans le code et le bundle navigateur |
| `npm run verify` | Tout ce qui précède, dans l'ordre |
| `npm run outbox:process` | Traite manuellement les e-mails en attente |
| `npm run report -- <slug>` | Indicateurs du webinaire (dénominateurs et données manquantes explicites) |
| `npm run attendance -- <slug> <export.csv>` | Import de la présence Teams |
| `npm run replay:link -- <slug> [jours]` | Lien replay signé temporaire |

## Créer un nouveau webinaire

1. Copier `src/config/events/suivi-visites-multisite.ts` sous un nouveau nom, changer **`id`** (unique, jamais réutilisé) et **`slug`**.
2. L'ajouter dans `src/config/index.ts`.
3. Remplir tous les champs `[À COMPLÉTER …]`. Le bandeau de préversion liste ce qui bloque la publication.
4. Déclarer la variable du lien Teams (`teams.joinUrlEnvVar`) dans Vercel, et `brevo.listId`.
5. Faire valider puis passer `schedule.validated`, `speakers[].validated` et `publication.validated` à `true`.
6. Après le direct : renseigner `replay` (hébergeur, URL d'intégration, autorisations), puis `status: "available"`.

**En production, un webinaire non validé ou contenant un placeholder renvoie une 404.**

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) : architecture, données, sécurité, anti-abus
- [docs/DESIGN-TOKENS.md](docs/DESIGN-TOKENS.md) : tokens provisoires et sources
- [docs/BREVO-TEAMS.md](docs/BREVO-TEAMS.md) : e-mails, outbox, Teams
- [docs/MESURE.md](docs/MESURE.md) : plan de mesure et définitions
- [docs/RECETTE.md](docs/RECETTE.md) : résultats de la recette
- [docs/CHECKLIST-DSI-DPO.md](docs/CHECKLIST-DSI-DPO.md) : validations requises
- [docs/MISE-EN-LIGNE.md](docs/MISE-EN-LIGNE.md) : étapes de mise en ligne
