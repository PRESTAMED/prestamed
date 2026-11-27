import type { Metadata, Viewport } from "next";
// Polices de la charte Prestamed, auto-hébergées (aucun appel à Google Fonts).
import "@fontsource/palanquin-dark/latin-600.css";
import "@fontsource/montserrat/latin-600.css";
import "@fontsource/montserrat/latin-700.css";
import "@fontsource/noto-sans/latin-400.css";
import "@fontsource/noto-sans/latin-500.css";
import "@fontsource/noto-sans/latin-700.css";
import "./globals.css";
import { baseUrl } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl()),
  title: { default: "Webinaires Prestamed", template: "%s | Webinaires Prestamed" },
  description: "Webinaires Prestamed pour les équipes RH : coordination et suivi administratif de la santé au travail.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#042D3F" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <a className="skip-link" href="#contenu">
          Aller au contenu
        </a>
        {children}
      </body>
    </html>
  );
}
