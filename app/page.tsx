import Link from "next/link";
import type { Metadata } from "next";
import { listEvents } from "@/config";
import { formatSlotFr } from "@/lib/datetime";
import { PreviewBanner, SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nos webinaires", robots: { index: false } };

export default function Home() {
  const events = listEvents();
  return (
    <>
      <PreviewBanner />
      <SiteHeader />
      <main id="contenu" className="section">
        <div className="container narrow">
          <span className="eyebrow">Webinaires</span>
          <h1>Les webinaires Prestamed</h1>
          {events.length === 0 ? (
            <p>Aucun webinaire n&apos;est programmé pour le moment.</p>
          ) : (
            <ul className="resource-list">
              {events.map((e) => (
                <li key={e.id}>
                  <Link href={`/webinaire/${e.slug}`}>
                    <span>
                      <strong>{e.title}</strong>
                      <br />
                      <span className="field__hint">{formatSlotFr(e) ?? "Date à venir"}</span>
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
