import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LocationMap } from "@/components/home/location-map";
import { BeachScene, BikeScene, CraneScene, ForestScene, LakeScene, SailingScene, VillageScene } from "@/components/illustrations/scenes";
import { Reveal } from "@/components/ui/reveal";
import { LAKE, type LakeTopic } from "@/content/lake";

export const metadata: Metadata = {
  title: "Que faire autour du Lac du Der",
  description: "Baignade, vélo, grues cendrées, forêt, navigation et villages à pans de bois : nos idées de sorties au Lac du Der pendant un séjour à Larzicourt.",
  alternates: { canonical: "/lac-du-der" },
};

function Activity({ topic, className = "", tipClassName = "text-muted" }: { topic: LakeTopic; className?: string; tipClassName?: string }) {
  return (
    <Reveal className={className}>
      <h2 className="section-title">{topic.title}</h2>
      <p className="reading mt-3">{topic.text}</p>
      <p className={`mt-3 max-w-[34rem] font-serif text-lg leading-snug font-normal! italic ${tipClassName}`}>{topic.tip}</p>
    </Reveal>
  );
}

const Art = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <Reveal className={`overflow-hidden rounded-card ${className}`}>{children}</Reveal>
);

export default function LakePage() {
  return (
    <article data-ambiance="lac">
      {/* Le paysage occupe tout l'en-tête : le ciel du dessin se prolonge derrière le texte. */}
      <header className="relative overflow-hidden bg-[#fae3b6]">
        <LakeScene className="absolute inset-x-0 bottom-0 h-72 w-full sm:h-96 xl:h-full" />
        <div className="wrap relative pt-9 pb-72 sm:pb-96 xl:min-h-[max(min(38rem,calc(100svh-6rem)),min(40vw,calc(100svh-6rem)))] lg:pt-16 xl:pb-56">
          <h1 className="page-title max-w-[9em]">Que faire autour du Lac du Der ?</h1>
          <p className="reading mt-4 max-w-[30rem]!">Le lac a été mis en eau en 1974 pour réguler la Marne. Il s&apos;étend entre la Marne et la Haute-Marne. Voici nos idées pour un week-end ou une semaine depuis Larzicourt.</p>
        </div>
      </header>

      <div className="wrap band space-y-11 lg:space-y-16">
        <section className="grid items-center gap-x-14 gap-y-6 lg:grid-cols-12">
          <Art className="lg:col-span-7"><BeachScene className="aspect-[3/2] w-full sm:aspect-[16/9]" /></Art>
          <Activity topic={LAKE.baignade} className="lg:col-span-5" />
        </section>
        <section className="grid items-center gap-x-14 gap-y-6 lg:grid-cols-12">
          <Art className="lg:order-2 lg:col-span-7"><BikeScene className="aspect-[3/2] w-full sm:aspect-[16/9]" /></Art>
          <Activity topic={LAKE.velo} className="lg:col-span-5" />
        </section>
      </div>

      {/* Les grues : la scène prend toute la largeur. */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#f9dca4] to-[#e6a35c]">
        <CraneScene className="absolute inset-x-0 bottom-0 h-80 w-full sm:h-96 xl:h-full" />
        <div className="wrap relative pt-11 pb-80 sm:pb-96 xl:min-h-[max(36rem,min(37.5vw,calc(100svh-6rem)))] lg:pt-20 xl:pb-24">
          <Activity topic={LAKE.grues} className="max-w-[32rem]" tipClassName="text-ink" />
        </div>
      </section>

      <div className="wrap band grid gap-x-8 gap-y-11 lg:grid-cols-12">
        <section className="lg:col-span-5">
          <Art><ForestScene className="aspect-[3/2] w-full lg:aspect-auto lg:h-[25rem]" /></Art>
          <Activity topic={LAKE.foret} className="mt-5" />
        </section>
        <section className="lg:col-span-7">
          <Art><SailingScene className="aspect-[3/2] w-full lg:aspect-auto lg:h-[25rem]" /></Art>
          <Activity topic={LAKE.navigation} className="mt-5" />
        </section>
      </div>

      {/* Les villages : le dessin est posé sur le bas de la section. */}
      <section className="overflow-hidden bg-tint">
        <div className="wrap grid gap-x-14 gap-y-4 pt-11 lg:grid-cols-12 lg:pt-14">
          <Activity topic={LAKE.villages} className="lg:col-span-4 lg:self-center lg:pb-20" />
          <div className="lg:col-span-8 lg:self-end"><VillageScene className="block w-full" /></div>
        </div>
      </section>

      <section className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <h2 className="section-title">Avant de partir</h2>
          <div className="reading mt-4">
            <p>Le niveau du lac change dans l&apos;année : il se remplit en hiver et au printemps, puis il baisse à la fin de l&apos;été et en automne.</p>
            <p>
              Pour les horaires, la surveillance des plages et les animations, consultez le{" "}
              <a className="link" href="https://www.lacduder.com" rel="noopener" target="_blank">site de l&apos;office de tourisme du Lac du Der</a>.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/reservation" className="btn btn-primary">Choisir mes dates</Link>
            <Link href="/le-mobil-home" className="btn btn-outline">Visiter le mobil-home</Link>
          </div>
        </Reveal>
        <div className="lg:col-span-7"><LocationMap /></div>
      </section>
    </article>
  );
}
