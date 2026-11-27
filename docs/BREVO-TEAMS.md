# Brevo et Microsoft Teams

## Verrous d'envoi

| Variables | Effet |
|---|---|
| `BREVO_MODE` ≠ `live` | Rien ne sort : contacts journalisés dans `<DATA_DIR>/brevo-contacts.log`, e-mails écrits dans `<DATA_DIR>/mails/*.html|txt` |
| `BREVO_MODE=live` | Synchronisation des contacts réelle |
| `BREVO_MODE=live` **et** `EMAIL_SENDING_ENABLED=true` **et** `BREVO_SENDER_EMAIL` | Envoi réel des e-mails |

**Aucun e-mail réel ni aucune campagne ne doit être activé sans validation écrite de Prestamed.**

## Paramétrage Brevo à prévoir (non réalisé)

1. Domaine d'envoi authentifié (SPF, DKIM, DMARC) et adresse expéditrice, par exemple `webinaires@…`.
2. Attributs de contact : `PRENOM`, `NOM`, `ENTREPRISE`, `FONCTION` (noms modifiables dans `src/server/brevo.ts`).
3. Une liste par webinaire, dont l'identifiant va dans `brevo.listId` de la configuration de l'événement.
4. Une liste « marketing » (`BREVO_MARKETING_LIST_ID`), alimentée **uniquement** pour les inscrits ayant coché la case facultative.
5. Clé API avec droits minimaux (contacts + transactionnel), stockée dans Vercel uniquement.

## E-mails

Modèles : `src/server/emails/templates.ts` (HTML + texte, textes provisoires).

| E-mail | Déclencheur | Contenu clé |
|---|---|---|
| Confirmation | Inscription créée (immédiat) | Rappel date / heure / durée, lien Teams, lien .ics |
| Rappel J-1 | 24 h avant (omis si inscription < 26 h avant) | Lien Teams |
| Rappel H-1 | 1 h avant | Lien Teams |
| Replay | `replay.status = available`, `diffusionAuthorized` et `notifyRegistrants` | Lien replay (signé si accès réservé) |
| Suivi commercial | **Non automatisé.** Uniquement via la liste marketing (consentement) ou intérêt légitime B2B validé par le DPO | — |

Une réinscription avec le même e-mail ne renvoie aucun e-mail. Pour vérifier ou relancer un job en `needs_review`, contrôler d'abord dans les logs Brevo (tags `<event.id>` et `<type>`, en-tête `X-Prestamed-Dedupe`), puis repasser le job en `pending` à la main si l'e-mail n'est pas parti.

## Microsoft Teams

Deux modes, définis par `teams.mode` dans la configuration :

- **`link-by-email`** (par défaut) : Prestamed crée une réunion Teams et place son lien dans la variable `TEAMS_URL_…`. Le lien n'apparaît que dans les e-mails, jamais dans les pages, le `.ics` ni le bundle (contrôles E2E et `check:secrets`). Options de réunion recommandées : salle d'attente pour les participants externes, micros et caméras désactivés pour les participants, rôle « présentateur » limité aux intervenants.
- **`teams-registration`** (webinaire Teams avec inscription native) : le formulaire Prestamed enregistre l'inscription, puis la confirmation invite à finaliser l'accès sur `teams.registrationUrl`. Pour éviter les doublons de saisie et de données, ce mode n'est à retenir que si le tenant l'impose. L'intégration via Microsoft Graph (création automatique des inscrits) est possible, mais nécessite un consentement d'application de l'administrateur du tenant : non réalisée sans validation DSI.

**Présence :** exporter le rapport de présence Teams en CSV, puis lancer `npm run attendance -- <slug> fichier.csv`. Seuls des totaux sont affichés, et le CSV ne doit pas être conservé.
