import type { Metadata, Viewport } from "next";
import "./globals.css";
import { baseUrl } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl()),
  title: { default: "Webinaires Prestamed", template: "%s | Webinaires Prestamed" },
  description: "Webinaires Prestamed pour les équipes RH : coordination et suivi administratif de la santé au travail.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B3C5D" };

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
