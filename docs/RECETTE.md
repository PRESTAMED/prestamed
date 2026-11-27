# Procès-verbal de recette technique — V1 locale (27/11/2026)

Environnement : conteneur Linux, Node 22, Next.js 16.4, build de production (`next start`), Chromium (Playwright 1.63), données fictives, Brevo en mode **mock**, stockage fichier.

## Résultats

| Contrôle | Commande | Résultat |
|---|---|---|
| Lint | `npm run lint` | ✅ 0 erreur |
| Typage | `npm run typecheck` | ✅ 0 erreur |
| Tests unitaires | `npm test` | ✅ 29 / 29 |
| Build production | `npm run build` | ✅ |
| Secrets (code + bundle navigateur) | `npm run check:secrets` | ✅ aucun secret |
| Tests E2E (desktop 1280 px + mobile Pixel 7) | `npm run test:e2e` | ✅ 35 réussis, 1 ignoré volontairement (clavier physique, mobile) |
| Dépendances de production | `npm audit --omit=dev` | ✅ 0 vulnérabilité (après passage à zod 4) |
| Migration SQL | PostgreSQL 16 local | ✅ voir ci-dessous |

## Couverture fonctionnelle vérifiée

| Exigence | Preuve |
|---|---|
| Formulaire valide → inscription enregistrée → confirmation | E2E « inscription réelle… » |
| Doublon (même e-mail, casse différente) → une seule inscription, un seul e-mail | E2E + unitaire + SQL |
| Erreurs par champ, récapitulatif focalisé, `aria-invalid` | E2E « formulaire invalide… » |
| E-mail grand public refusé | E2E + unitaire |
| Champ piège, soumission trop rapide, jeton absent | unitaires + E2E API |
| Limitation par IP | unitaire |
| Panne de stockage → 503, aucune confirmation | unitaire |
| Fonctionnement sans JavaScript (303) | E2E |
| Origine étrangère (403), JSON invalide (400), webinaire inconnu (404) | E2E |
| Confirmation sans inscription → état neutre ; cookie falsifié refusé ; mode test explicite | E2E |
| Aucune donnée personnelle dans l'URL ni dans la page | E2E |
| Lien Teams absent des pages, du .ics et du bundle | E2E + `check:secrets` |
| .ics (UTC, lignes ≤ 75 octets), liens Google / Outlook | unitaire + E2E |
| E-mail de confirmation généré (mock) avec lien Teams | E2E + unitaire |
| Rappel J-1 à l'heure, H-1 annulé après le début | unitaire |
| Timeout Brevo → `needs_review`, aucun renvoi automatique | unitaire + SQL |
| Erreur 5xx → nouvelle tentative différée puis succès | unitaire |
| Replay réservé : non-inscrit bloqué, lien signé invalide refusé, `noindex` | E2E |
| Replay disponible : lecteur à la demande (aucune iframe avant clic), chapitres, ressources | E2E |
| Webinaire passé : formulaire fermé, lien vers le replay | E2E |
| Production : événement non validé → 404 ; stockage fichier et secret manquant refusés | unitaire |
| Accessibilité axe (WCAG 2.1 A/AA, impacts « serious » / « critical ») | E2E sur opt-in, erreurs, confirmation, replay (desktop + mobile) |
| Pas de défilement horizontal | E2E desktop + mobile |
| Mesure : liste fermée, valeur contenant un e-mail rejetée ; cron protégé | E2E |

SQL (`0001_init.sql` sur PostgreSQL 16) : migration appliquée ; doublon → 1 ligne et 1 job ; clé de déduplication réécrite avec l'id réel ; verrou respecté ; envoi interrompu → `needs_review` ; compteurs ; rôle `anon` refusé.

## Anomalies corrigées pendant la recette

1. L'expiration des jetons ignorait l'horloge fournie (le test du délai de remplissage échouait) : corrigé dans `src/lib/signing.ts`.
2. Contraste insuffisant d'un placeholder sur le bandeau bleu (axe) : corrigé dans le CSS.
3. Vulnérabilité élevée zod 3 : migration vers zod 4.
4. Lint React : UTM lus dans un `useEffect`. Ils sont désormais filtrés côté serveur (fonctionne aussi sans JavaScript).
5. Mention « lien personnel » inexacte pour un lien Teams partagé : reformulée.

## Non testé / limites connues

- `SupabaseStore` (appels supabase-js / PostgREST) : **non exécuté contre un vrai projet Supabase**. Seul le SQL a été validé.
- API Brevo réelle : non appelée (aucun compte connecté). Les formats de requête suivent la documentation Brevo v3, à vérifier en préversion.
- Le limiteur de débit en mémoire n'est pas partagé entre instances serverless (voir ARCHITECTURE.md §Anti-abus).
- Lecteurs d'écran réels (NVDA, VoiceOver) : non testés. Seuls axe et la navigation clavier l'ont été.
- Navigateurs Firefox et Safari : non testés (Chromium uniquement).
- Les tests E2E de bout en bout prennent environ 27 s. Ils nécessitent un `npm run build` préalable.
