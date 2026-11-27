import type { Metadata } from "next";
import { site } from "@/config/site";
import { PreviewBanner, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Txt } from "@/components/Txt";

export const metadata: Metadata = { title: "Mentions légales et confidentialité", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function LegalPage() {
  const l = site.legal;
  return (
    <>
      <PreviewBanner />
      <SiteHeader />
      <main id="contenu" className="section">
        <div className="container narrow prose-legal">
          <h1>Mentions légales et confidentialité</h1>
          <p className="ph">[Textes provisoires : à faire valider par la direction et le DPO de Prestamed avant mise en ligne.]</p>

          <h2>Éditeur du site</h2>
          <p>
            <Txt value={l.publisher} />
          </p>
          <p>
            Directeur de la publication : <Txt value={l.publicationDirector} />
          </p>
          <p>
            Contact : <Txt value={l.contactEmail} />
          </p>

          <h2>Hébergement</h2>
          <p>{l.host}</p>
          <p>{l.hostNote}</p>

          <h2 id="confidentialite">Données personnelles</h2>
          <p>
            <Txt value={site.privacyNotice.text} />
          </p>
          <p>
            Données collectées : prénom, nom, adresse e-mail professionnelle, entreprise, fonction (facultative), choix de recevoir des
            informations commerciales, et le cas échéant la source de la visite (paramètres de campagne). Aucune donnée de santé ni aucune donnée
            relative aux salariés de votre entreprise n&apos;est collectée.
          </p>
          <p>
            Sous-traitants techniques : hébergement (Vercel), base de données (Supabase, région Paris — si activée), envoi d&apos;e-mails (Brevo),
            visioconférence (Microsoft Teams). [À COMPLÉTER – liste validée par le DPO et références des contrats de sous-traitance]
          </p>
          <p>
            Délégué à la protection des données : <Txt value={l.dpoContact} />. Vous pouvez également introduire une réclamation auprès de la CNIL.
          </p>

          <h2>Mesure d&apos;audience</h2>
          <p>
            Ce site ne dépose aucun cookie publicitaire ni traceur tiers. Une mesure d&apos;audience strictement agrégée (nombre de visites par page
            et par jour, sans cookie, sans adresse IP et sans identifiant) est réalisée pour le fonctionnement et l&apos;amélioration du service. Un
            cookie technique est déposé après votre inscription pour afficher votre confirmation et, le cas échéant, l&apos;accès au replay.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
