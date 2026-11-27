# Design tokens — statut : PROVISOIRE, À VALIDER

## Sources consultées

| Source | Résultat |
|---|---|
| https://www.prestamed.fr/ | **Inaccessible** depuis l'environnement de développement (refus du proxy réseau, HTTP 403). Aucune couleur, police ni logo n'a pu être relevé. |
| Charte graphique / fichiers fournis | Aucun fichier fourni. La recherche Google Drive a échoué (permission du connecteur manquante). |
| https://horizon-masterclass.vercel.app/demonstration | Inaccessible (même cause). Seul le parcours décrit dans le brief a été repris. Aucun élément de marque Horizon IA n'est utilisé. |

**Conséquence : toutes les valeurs ci-dessous sont des propositions neutres, à remplacer.** Elles se trouvent dans `src/design/tokens.ts` (e-mails) et dans `app/globals.css` (variables CSS) : il faut modifier les deux.

## Valeurs provisoires

| Token | Valeur | Usage | Contraste |
|---|---|---|---|
| `primary` | `#0B3C5D` | boutons, wordmark, bandeau CTA | 11,6:1 sur blanc |
| `primaryHover` | `#082C45` | survol | — |
| `accent` | `#1F6E5E` | sur-titres, numéros, puces | 5,9:1 sur blanc |
| `ink` | `#14212B` | texte | 16:1 |
| `muted` | `#4A5A67` | texte secondaire | 7,0:1 |
| `surfaceAlt` | `#F4F7F9` | fonds de sections | — |
| `border` | `#D5DEE5` | bordures | décoratif |
| `focus` | `#1D5FBF` | anneau de focus 3 px | > 3:1 |
| `danger` | `#B42318` | erreurs | 6,5:1 |
| Police | pile système (`system-ui`, Segoe UI, Roboto, Arial) | tout | — |
| Rayons | boutons 8 px, cartes 12 px, champs 6 px | — | — |

Le contraste AA est contrôlé automatiquement par axe dans les tests E2E.

## Logo

Aucun logo autorisé n'a été fourni. L'en-tête utilise un **wordmark texte « PRESTAMED »** provisoire (`src/components/SiteChrome.tsx`). Pour le remplacer, il faut le fichier SVG officiel et la validation d'usage (zone de protection, version sur fond foncé).

## À fournir par Prestamed

- [ ] Couleurs HEX officielles (primaire, secondaire, neutres)
- [ ] Typographies et licence web (auto-hébergement des fichiers WOFF2 : la CSP n'autorise que `font-src 'self'`)
- [ ] Logo SVG autorisé (fond clair + fond foncé)
- [ ] Style de boutons et éléments graphiques éventuels
- [ ] Photos des intervenants validées
