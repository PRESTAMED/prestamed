# Checklist DSI / DPO avant mise en ligne

Chaque point doit être validé par écrit (nom, date). Aucun ne l'est à ce jour.

## Direction / marketing

- [ ] Titre, sous-titre, bénéfices, déroulé, FAQ validés (`publication.validated`)
- [ ] Date et heure définitives (`schedule.validated`)
- [ ] Intervenant(s) : nom, fonction, biographie, photo validés par la personne (`speakers[].validated`)
- [ ] Gratuité et conditions de participation (réponse FAQ)
- [ ] Preuves sociales : uniquement avec autorisation écrite (`proofs[].authorizationRef`) ; sinon section masquée
- [ ] Lien de prise de rendez-vous commercial (`booking.url`)
- [x] Charte relevée sur prestamed.fr et logo officiel intégré, sur demande de Daniel Wantz (27/11/2026) ; logo SVG à fournir (voir DESIGN-TOKENS.md)

## DPO / RGPD

- [ ] Base légale de l'inscription (mesures précontractuelles / intérêt légitime) et texte de la notice (`site.privacyNotice`, version incrémentée)
- [ ] Consentement marketing distinct, non pré-coché (implémenté) ; texte validé
- [ ] Durée de conservation (`retention.deleteRegistrationsAfterDays`, 365 j provisoire) ; purge automatique par le cron
- [ ] Inscription au registre des traitements
- [ ] Sous-traitants : Vercel (hébergement, transfert hors UE à encadrer : DPA, clauses contractuelles types), Supabase (région Paris), Brevo, Microsoft (Teams) ; DPA signés
- [ ] Mesure d'audience agrégée sans cookie : confirmation de l'exemption de consentement
- [ ] Cookie technique d'inscription (httpOnly, 120 jours, limité aux pages du webinaire) : mention dans la politique
- [ ] Procédure d'exercice des droits (accès, effacement) : suppression d'une inscription en base **et** dans Brevo
- [ ] Mentions légales complètes (éditeur, directeur de publication, contact DPO)
- [ ] Replay : autorisations de diffusion des intervenants ; aucun participant identifiable ni donnée de santé dans l'enregistrement ; durée de mise à disposition
- [ ] Consigne aux participants : aucune information nominative ou de santé sur les salariés pendant les questions / réponses (présente dans la FAQ)

## DSI / sécurité

- [ ] Dépôt GitHub privé dans l'organisation Prestamed, protection de la branche `main`, revue obligatoire
- [ ] Compte Vercel professionnel (Pro/Team) au nom de Prestamed ; région des fonctions `cdg1` validée
- [ ] Projet Supabase **distinct** pour la recette et pour la production, région Paris (eu-west-3), sauvegardes, accès restreint
- [ ] Secrets générés et stockés dans Vercel uniquement : `APP_SIGNING_SECRET` (≥ 32 caractères aléatoires), `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`
- [ ] Domaine ou sous-domaine (ex. `webinaires.prestamed.fr`) : DNS, HTTPS
- [ ] Brevo : domaine d'envoi authentifié (SPF, DKIM, DMARC), clé API à droits minimaux
- [ ] Teams : création de la réunion, salle d'attente, rôles ; choix du mode `link-by-email` ou inscription native
- [ ] Anti-abus : règle de rate limiting Vercel Firewall ou Turnstile
- [ ] Hébergeur vidéo du replay (Vimeo / YouTube nocookie / autre) ; liste blanche et CSP ajustées
- [ ] Supervision : alerte sur jobs `failed` / `needs_review` et sur erreurs 5xx
- [ ] Confirmation : aucun accès à PrestaGestion ni aux données de salariés
