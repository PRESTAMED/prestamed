/**
 * DESIGN TOKENS PRESTAMED — VALEURS PROVISOIRES, À FAIRE VALIDER.
 *
 * Le site https://www.prestamed.fr/ n'était pas accessible depuis l'environnement
 * de développement (réseau bloqué) et aucune charte graphique n'a été fournie :
 * aucune couleur, typographie ni logo officiel n'a pu être relevé.
 * Chaque valeur ci-dessous est une proposition neutre (sobre, B2B, contrastes AA)
 * à remplacer par la charte officielle. Voir docs/DESIGN-TOKENS.md.
 *
 * Ces valeurs sont dupliquées en variables CSS dans app/globals.css : modifier les deux.
 */
export const tokens = {
  status: "PROVISOIRE – à valider avec la charte Prestamed",
  color: {
    primary: "#0B3C5D", // bleu profond — provisoire
    primaryHover: "#082C45",
    onPrimary: "#FFFFFF",
    accent: "#1F6E5E", // vert-bleu sourd, contraste AA sur blanc — provisoire
    accentSoft: "#E6F2EF",
    ink: "#14212B",
    muted: "#4A5A67",
    surface: "#FFFFFF",
    surfaceAlt: "#F4F7F9",
    border: "#D5DEE5",
    focus: "#1D5FBF",
    danger: "#B42318",
    dangerSoft: "#FDECEA",
    success: "#1F7A4D",
    successSoft: "#E8F5EE",
    warningSoft: "#FFF6DB",
    warningInk: "#6B4E00",
  },
  font: {
    sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  radius: { button: "8px", card: "12px", input: "6px" },
} as const;
