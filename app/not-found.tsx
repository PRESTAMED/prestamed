import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="contenu" className="section">
        <div className="container narrow">
          <h1>Page introuvable</h1>
          <p>Ce webinaire n&apos;existe pas ou n&apos;est plus accessible.</p>
          <Link className="btn" href="/">
            Voir les webinaires
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
