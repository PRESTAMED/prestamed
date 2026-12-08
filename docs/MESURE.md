# Plan de mesure

## Principe

Compteurs agrégés `(webinaire, événement, jour)`, **sans cookie, sans IP, sans identifiant**, stockés dans `metric_counters`. Aucun outil analytique tiers n'est chargé. Cette configuration vise l'exemption de consentement de la CNIL pour la mesure d'audience, **à confirmer par le DPO**. L'ajout d'un outil tiers (GA4, Matomo Cloud…) exigerait un bandeau de consentement préalable.

## Événements

| Événement | Où | Source |
|---|---|---|
| `optin_view` | Affichage de la page opt-in | client (beacon) |
| `registration_created` | Inscription réellement enregistrée | **serveur** |
| `registration_duplicate` | Réinscription d'un e-mail déjà inscrit | serveur |
| `registration_rejected` | Champ piège / jeton invalide / soumission trop rapide | serveur |
| `confirmation_view` | Affichage de la confirmation (inscription prouvée) | client |
| `calendar_click_ics` / `_google` / `_outlook` | Clic sur un bouton agenda | client |
| `booking_click` | Clic vers le lien de rendez-vous | client |
| `replay_view` | Page replay avec accès accordé et vidéo disponible | client |
| `replay_play` | Lancement du lecteur | client |
| `resource_click` | Téléchargement d'une ressource | client |
| `share_copy` | Copie du lien d'inscription (invitation d'un collègue) | client |
| `share_email` | Ouverture d'un e-mail d'invitation (lien public uniquement) | client |
| Présence | Import du rapport Teams | import CSV |

L'API `/api/mesure` n'accepte que cette liste fermée et rejette toute autre valeur, par exemple une chaîne contenant un e-mail.

## Indicateurs (`npm run report -- <slug>`)

| Indicateur | Numérateur | Dénominateur | Limites |
|---|---|---|---|
| Inscriptions uniques | inscriptions en base | — | unicité (webinaire, e-mail normalisé) |
| Taux d'inscription | inscriptions uniques | vues opt-in | les vues sont des pages vues, pas des visiteurs uniques : taux sous-estimé ; robots inclus |
| Présence | inscrits marqués présents | inscriptions uniques | « donnée manquante » tant que le rapport Teams n'est pas importé ; participants non inscrits non comptés |
| Vues replay | `replay_view` | — | pages vues ; lancements : `replay_play` |
| RDV attribuables | — | — | **donnée manquante** : nécessite l'export de l'outil de prise de RDV (paramètre UTM ou source à convenir) ; seuls les clics `booking_click` sont mesurés |

Le rapport affiche explicitement « donnée manquante » ou « non calculable » plutôt qu'un zéro trompeur.
