# Architecture

## Vue d'ensemble

```
Navigateur ──► Next.js (App Router, Vercel, fonctions cdg1 – Paris)
                 │  pages : opt-in / confirmation / replay  (rendu serveur, aucun secret côté client)
                 │  POST /api/webinaires/[slug]/inscriptions
                 │        validation → anti-abus → transaction (inscription + consentements + outbox)
                 │        → cookie signé httpOnly → redirection confirmation
                 ▼
             Stockage (interface Store)
                 ├─ FileStore     : local / recette uniquement (refusé en production)
                 └─ SupabaseStore : PostgreSQL Paris, RLS, fonctions SQL atomiques
                 ▼
             Outbox ──(cron 10 min + traitement immédiat après inscription)──► Brevo
                                                                         ├─ contacts / listes
                                                                         └─ e-mails transactionnels
Microsoft Teams : lien de réunion privé, lu depuis une variable d'environnement, envoyé uniquement par e-mail.
```

## Pourquoi une base en plus de Brevo ?

Brevo seul ne garantit pas les trois exigences du tunnel :

- **Une inscription enregistrée une seule fois.** Il faut une contrainte d'unicité `(event_id, email)` avant tout appel externe.
- **Pas de fausse confirmation.** La page de confirmation vérifie l'existence réelle de l'inscription.
- **Reprise des synchronisations sans double envoi.** Il faut une outbox transactionnelle.

Le modèle est volontairement minimal : `events`, `registrations`, `consents`, `outbox`, `metric_counters` (voir `supabase/migrations/0001_init.sql`). Si Prestamed préfère s'en passer, il faut accepter une confirmation directe via Brevo, sans outbox. Ce choix est déconseillé.

## Flux d'inscription

1. La page opt-in est rendue côté serveur avec un **jeton de formulaire signé** (horodatage).
2. La soumission passe par `fetch` JSON. Sans JavaScript, le formulaire natif est redirigé en 303.
3. Contrôles serveur, dans l'ordre :
   - inscriptions ouvertes ;
   - champ piège vide ;
   - jeton valide et délai minimal de remplissage atteint ;
   - limitation par IP (l'IP n'est ni stockée ni journalisée) ;
   - validation Zod ;
   - limitation par e-mail.
4. Transaction : inscription (ou récupération de l'existante), consentements versionnés, jobs outbox (contact, confirmation, J-1, H-1) avec `dedupe_key` unique.
5. Le serveur pose un cookie httpOnly signé (identifiant opaque, chemin `/webinaire/<slug>`) et redirige vers la confirmation. **Aucune donnée personnelle dans l'URL.**
6. En cas d'erreur de stockage, le serveur renvoie une **503 avec un message explicite**, sans redirection ni confirmation.
7. Après la réponse, `after()` déclenche le traitement de l'outbox. En cas d'échec, le cron reprend.

## Outbox et garantie anti-doublon

| Situation | Comportement |
|---|---|
| Erreur Brevo explicite 429 / 5xx | Nouvelle tentative différée (2, 4, 8, 16 min), 5 tentatives au maximum |
| Erreur 4xx | `failed`, sans renvoi |
| Timeout ou coupure réseau pendant l'envoi | `needs_review` : **jamais renvoyé automatiquement** (au plus une fois) |
| Worker interrompu en `sending` | `needs_review` à l'expiration du verrou |
| Worker interrompu en `processing` (avant envoi) | Repris |
| Rappel dont la date a changé | Reprogrammé à partir de la configuration courante |
| Rappel après le début du webinaire | Annulé |
| E-mail replay | Créé par le cron quand `replay.status = available` et `notifyRegistrants = true`, une seule fois par inscrit |

## Sécurité

- Secrets uniquement dans les variables d'environnement Vercel (`.env.example` ne contient que des noms). `npm run check:secrets` vérifie le code et le bundle.
- Clé Supabase `service_role` côté serveur uniquement. RLS activée sans aucune politique pour `anon` / `authenticated`.
- En-têtes de sécurité : CSP stricte, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`.
- Contrôle d'origine sur l'API d'inscription, cron protégé par `CRON_SECRET` (comparaison à temps constant).
- Replay réservé : cookie d'inscription **ou** lien signé temporaire générique (sans identifiant personnel). Page `noindex` sauf accès public validé.
- Le lecteur vidéo n'est chargé qu'au clic (aucun traceur tiers avant action). Hébergeurs limités à une liste blanche (`src/lib/embed.ts`).
- Aucun accès à PrestaGestion, aucune donnée de salarié, aucun champ libre sensible : la fonction est une liste fermée.

## Anti-abus en production

Le limiteur en mémoire est une première barrière, mais n'est pas partagé entre instances serverless. Avant un webinaire à forte audience, deux options :

- **(a)** activer Vercel Firewall (règle de rate limiting sur `/api/webinaires/*/inscriptions`) ;
- **(b)** ajouter Cloudflare Turnstile (à valider DPO).

L'idempotence en base reste la garantie finale contre les doublons.

## Environnements

| | development | preview | production |
|---|---|---|---|
| Stockage | fichier | Supabase **test** | Supabase **prod** |
| Brevo | mock | mock ou live (sandbox) | live |
| `EMAIL_SENDING_ENABLED` | false | false (sauf recette validée) | true après validation |
| Événements non validés | visibles + bandeau | visibles + bandeau, `noindex` | 404 |
| Jeu de recette | visible | visible | jamais |
