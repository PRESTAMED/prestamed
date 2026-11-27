# Étapes de mise en ligne

Chaque étape nécessite une validation explicite de Prestamed. Aucune n'a été exécutée.

## 1. Dépôt
1. Créer un dépôt **privé** dans l'organisation GitHub de Prestamed, puis pousser ce projet.
2. Protéger `main` (pull request + revue + vérifications CI : `npm run verify`).

## 2. Supabase (recette, puis production)
1. Créer le projet en région **Paris (eu-west-3)**.
2. Exécuter `supabase/migrations/0001_init.sql`.
3. Vérifier que les tables ont la RLS active et qu'aucune politique publique n'existe.

## 3. Vercel
1. Importer le dépôt dans le compte professionnel Prestamed.
2. Variables (Preview = recette, Production = prod), noms dans `.env.example` :
   - `APP_ENV` = `preview` / `production`
   - `APP_BASE_URL`
   - `APP_SIGNING_SECRET` (`openssl rand -hex 32`)
   - `STORAGE_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `BREVO_MODE`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `BREVO_MARKETING_LIST_ID`
   - `EMAIL_SENDING_ENABLED=false` jusqu'à validation
   - `CRON_SECRET` (Vercel l'envoie automatiquement au cron)
   - `ANALYTICS_MODE=aggregate`
   - `TEAMS_URL_<…>` pour chaque webinaire
3. `vercel.json` fixe la région `cdg1` et un cron **quotidien** (compatible avec la formule Hobby). Sur un compte Pro, passer `schedule` à `*/10 * * * *` : c'est indispensable pour les rappels H-1.

## 4. Recette en préversion
1. Déployer une préversion avec `BREVO_MODE=mock` : parcours complet et `npm run report`.
2. Passer `BREVO_MODE=live` + `EMAIL_SENDING_ENABLED=true` **avec des adresses internes uniquement**. Vérifier confirmation, J-1 et H-1 (avec une date de test proche), puis le replay.
3. Relancer `npm run test:e2e` sur l'URL de préversion si besoin.

## 5. Production
1. Compléter et valider la configuration de l'événement : plus aucun `[À COMPLÉTER]`, les drapeaux `validated` à `true`.
2. Supprimer le jeu de recette ou le laisser (il n'est jamais chargé en production).
3. Domaine, puis `APP_ENV=production`, puis déploiement.
4. Contrôles : la page opt-in s'affiche (404 si un élément n'est pas validé), une inscription interne de bout en bout fonctionne, l'e-mail est reçu, `robots.txt` est correct.

## 6. Après le direct
1. Importer la présence : `npm run attendance -- <slug> export.csv`.
2. Mettre en ligne la vidéo chez l'hébergeur approuvé, puis renseigner `replay` (URL embed, chapitres, synthèse, ressources, `diffusionAuthorized`, `notifyRegistrants`) et redéployer. Le cron envoie l'e-mail replay une seule fois.
3. Suivre les indicateurs : `npm run report -- <slug>`.
4. Laisser la purge automatique s'appliquer à l'échéance de conservation.
