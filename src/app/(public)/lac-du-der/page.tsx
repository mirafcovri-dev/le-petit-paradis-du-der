import type { Metadata } from "next";
import Link from "next/link";
import { LocationMap } from "@/components/home/location-map";
import { LAKE_TOPICS } from "@/content/lake";

export const metadata: Metadata = {
  title: "Que faire autour du Lac du Der",
  description: "Plages, vélo, sports nautiques, grues cendrées et balades en forêt : nos idées de sorties au Lac du Der pendant un séjour en famille à Larzicourt.",
  alternates: { canonical: "/lac-du-der" },
};

export default function LakePage() {
  return (
    <article>
      <header className="bg-lake text-white">
        <div className="wrap grid gap-x-14 gap-y-4 py-9 lg:grid-cols-12 lg:items-end lg:py-14">
          <h1 className="section-title text-white! lg:col-span-6">Que faire autour du Lac du Der ?</h1>
          <p className="reading text-white/90 lg:col-span-6">Le lac a été mis en eau en 1974 pour réguler la Marne. Il s&apos;étend entre la Marne et la Haute-Marne. Voici quelques idées pour occuper un week-end ou une semaine depuis Larzicourt.</p>
        </div>
      </header>
      <div className="wrap band">
        <div className="gap-x-14 md:columns-2">
          {LAKE_TOPICS.map(({ title, text }) => (
            <section key={title} className="mb-8 break-inside-avoid">
              <h2 className="font-serif text-2xl text-lake">{title}</h2>
              <p className="reading mt-2">{text}</p>
            </section>
          ))}
        </div>
        <div className="mt-2 grid gap-x-14 gap-y-7 border-t border-sand-deep pt-9 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif text-2xl text-forest">Avant de partir</h2>
            <div className="reading mt-2">
              <p>
                Pour les horaires, les dates de surveillance des plages et les animations, le mieux est de consulter le{" "}
                <a className="link" href="https://www.lacduder.com" rel="noopener" target="_blank">site de l&apos;office de tourisme du Lac du Der</a>.
              </p>
              <p>Le mobil-home se trouve sur la presqu&apos;île de Larzicourt. La carte montre le secteur.</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/reservation" className="btn btn-primary">Choisir mes dates</Link>
              <Link href="/galerie" className="btn btn-outline">Voir le mobil-home en photos</Link>
            </div>
          </div>
          <div className="lg:col-span-7"><LocationMap /></div>
        </div>
      </div>
    </article>
  );
}
