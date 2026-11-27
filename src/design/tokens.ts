/**
 * DESIGN TOKENS PRESTAMED — relevés sur https://www.prestamed.fr/ le 27/11/2026
 * (kit Elementor global « post-23.css », styles de boutons « post-38.css »/« post-80.css »,
 * logo officiel « LogoPrestamedStandard », pastille « Pastille_prestamed_512x512 »).
 * Voir docs/DESIGN-TOKENS.md pour les sources détaillées et les écarts justifiés (accessibilité).
 * Ces valeurs sont dupliquées en variables CSS dans app/globals.css : modifier les deux.
 */
export const tokens = {
  status: "Relevé sur prestamed.fr — à confirmer avec la charte officielle si elle existe",
  color: {
    primary: "#045C7C", // --e-global-color-primary / secondary
    primaryHover: "#042D3F", // survol des boutons
    navy: "#042D3F", // --e-global-color-accent (fond du hero)
    cyan: "#00BDFF", // surlignage du titre et bandeau du hero
    tealLight: "#66BDBD",
    onPrimary: "#FFFFFF",
    accent: "#045C7C",
    accentSoft: "#E6F1F5", // teinte dérivée
    ink: "#000000", // --e-global-color-text
    muted: "#4A5560",
    surface: "#FFFFFF",
    surfaceAlt: "#F4F8FA", // teinte dérivée
    border: "#E8E8E8",
    focus: "#045C7C",
    danger: "#B42318",
    dangerSoft: "#FDECEA",
    success: "#1F7A4D",
    successSoft: "#E8F5EE",
    warningSoft: "#FFF6DB",
    warningInk: "#6B4E00",
  },
  font: {
    display: '"Palanquin Dark", Montserrat, Arial, sans-serif', // --e-global-typography-primary (600)
    heading: 'Montserrat, Arial, sans-serif', // --e-global-typography-secondary (600)
    sans: '"Noto Sans", Arial, Helvetica, sans-serif', // --e-global-typography-text / accent
  },
  radius: { button: "4px", card: "16px", input: "4px" },
  logo: { src: "/brand/logo-prestamed.png", width: 245, height: 59 },
} as const;
