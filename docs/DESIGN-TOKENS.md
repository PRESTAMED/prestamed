# Design tokens — charte relevée sur prestamed.fr

## Sources (consultées le 27/11/2026)

| Source | Élément relevé |
|---|---|
| `https://www.prestamed.fr/wp-content/uploads/elementor/css/post-23.css` (kit Elementor global) | Couleurs globales `primary` / `secondary` `#045C7C`, `accent` `#042D3F`, `text` `#000000` ; typographies globales |
| `post-38.css`, `post-80.css` (en-tête / pied) | Boutons : fond `#045C7C`, survol `#042D3F`, rayon 4 px, marges 13 × 32 px, Noto Sans |
| `post-918.css` | Cartes : rayon 16 px ; ombre `rgba(16,24,40,.1)` |
| Page d'accueil (rendu) | Hero bleu nuit `#042D3F`, surlignage et bandeau cyan `#00BDFF`, bandeau supérieur `#045C7C` avec le téléphone |
| `/wp-content/uploads/2026/03/LogoPrestamedStandard-e1793568440765.png` | Logo officiel (alt « Logo Offciel PRESTAMED ») → `public/brand/logo-prestamed.png` (recadré, fond rendu transparent) |
| `/wp-content/uploads/2026/03/cropped-Pastille_prestamed_512x512-1-192x192.png` | Pastille « P » → favicon `app/icon.png` |

## Couleurs

| Token | Valeur | Origine | Usage |
|---|---|---|---|
| `primary` | `#045C7C` | kit global | boutons, titres H2, bandeau supérieur |
| `navy` | `#042D3F` | kit global (accent) | fond du hero, bandeau CTA, survol des boutons |
| `cyan` | `#00BDFF` | page d'accueil | sur-titres et filet du hero, bandeaux, bouton CTA sur fond sombre |
| `tealLight` | `#66BDBD` | CSS Elementor | réserve |
| `ink` | `#000000` | kit global | texte |
| `border` | `#E8E8E8` | CSS Elementor | bordures |
| `accentSoft` `#E6F1F5`, `surfaceAlt` `#F4F8FA`, `muted` `#4A5560` | dérivées | — | fonds clairs, texte secondaire (contraste AA) |

## Typographies (auto-hébergées via `@fontsource`, aucun appel à Google Fonts)

| Rôle | Police | Graisse |
|---|---|---|
| H1 | Palanquin Dark | 600 |
| H2 / H3 | Montserrat | 600 |
| Texte, boutons, formulaires | Noto Sans | 400 / 500 |

## Écarts volontaires (accessibilité RGAA / WCAG AA)

1. Le site utilise Noto Sans en graisse **300** pour le texte. Le tunnel utilise **400**, plus lisible dans les formulaires.
2. Le site utilise un bouton cyan à texte blanc (contraste 2,2:1, insuffisant). Sur fond sombre, le tunnel garde le cyan mais avec un texte **bleu nuit `#042D3F`** (contraste supérieur à 7:1).
3. L'anneau de focus (3 px, `#045C7C`, cyan sur fond sombre) n'existe pas sur le site : il est ajouté pour la navigation clavier.

## À demander à Prestamed

- [ ] Logo **SVG**. Le PNG du site ne fait que 360 px et reste légèrement flou sur écran Retina.
- [ ] Version du logo pour fond sombre, le cas échéant
- [ ] Confirmation que ces éléments correspondent bien à la charte officielle en vigueur
