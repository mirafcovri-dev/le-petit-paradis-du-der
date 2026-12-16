import type { Metadata } from "next";
import Link from "next/link";
import { LocationMap } from "@/components/home/location-map";
import { LAKE_TOPICS } from "@/content/lake";

export const metadata: Metadata = {
  title: "Que faire au Lac du Der depuis Larzicourt",
  description: "Plages, tour du lac à vélo, sports nautiques, grues cendrées et balades en forêt : idées de visites pour vos vacances en famille au Lac du Der, près de Larzicourt.",
  alternates: { canonical: "/lac-du-der" },
};

export default function LakePage() {
  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="section-title max-w-3xl">Que faire au Lac du Der depuis la presqu&apos;île de Larzicourt</h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed">
        Mis en eau en 1974 pour réguler le cours de la Marne, le Lac du Der est devenu une destination à part entière, entre la Marne et la Haute-Marne. Voici de quoi remplir un week-end ou une semaine, en toute saison.
      </p>
      <div className="mt-12">
        {LAKE_TOPICS.map(({ icon: Icon, title, long }) => (
          <section key={title} className="grid gap-3 border-t border-sand-deep py-8 sm:grid-cols-[17rem_1fr] sm:gap-8">
            <h2 className="flex items-center gap-3 self-start font-serif text-xl text-forest-deep">
              <Icon aria-hidden strokeWidth={1.7} className="shrink-0 text-lake" />
              {title}
            </h2>
            <p className="text-lg leading-relaxed">{long}</p>
          </section>
        ))}
      </div>
      <p className="rounded-card bg-lake-soft p-6 text-lg">
        Horaires, dates de surveillance des plages et animations :{" "}
        <a className="link" href="https://www.lacduder.com" rel="noopener" target="_blank">site de l&apos;office de tourisme du Lac du Der</a>.
      </p>
      <h2 className="mt-14 mb-5 font-serif text-2xl text-forest-deep">Se repérer</h2>
      <LocationMap />
      <div className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-card bg-forest p-7 text-white">
        <p className="max-w-xl font-serif text-xl">Le mobil-home se trouve sur la presqu&apos;île, au milieu des arbres.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/reservation" className="btn btn-light">Voir les disponibilités</Link>
          <Link href="/galerie" className="btn border border-white/50">Voir les photos</Link>
        </div>
      </div>
    </article>
  );
}
