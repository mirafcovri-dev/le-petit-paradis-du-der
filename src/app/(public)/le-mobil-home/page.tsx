import type { Metadata } from "next";
import Link from "next/link";
import { PhotoFigure, PhotoViewer } from "@/components/gallery/photo-viewer";
import { PageHeader } from "@/components/layout/page-header";
import { Reveal } from "@/components/ui/reveal";
import { GALLERY, PHOTOS } from "@/config/photos";
import { EQUIPMENT } from "@/content/home";

export const metadata: Metadata = {
  title: "Le mobil-home, pièce par pièce",
  description: "Salon, cuisine équipée, trois chambres pour six personnes et terrasse en bois : la visite de notre mobil-home à louer à Larzicourt, près du Lac du Der.",
  alternates: { canonical: "/le-mobil-home" },
};

export default function MobileHomePage() {
  return (
    <div data-ambiance="bois">
      <PageHeader title="Le mobil-home">
        <p>C&apos;est un mobil-home IRM, installé au PRL de la Forêt, sur la presqu&apos;île de Larzicourt. La cuisine est ouverte sur le salon. Il y a trois chambres et une terrasse en bois.</p>
      </PageHeader>

      <PhotoViewer photos={GALLERY}>
        {/* Salon */}
        <section className="wrap band">
          <div className="grid gap-x-14 gap-y-4 lg:grid-cols-12">
            <h2 className="section-title lg:col-span-5">Le salon</h2>
            <p className="reading lg:col-span-7">On tient à plusieurs sur le canapé d&apos;angle, face à la télévision. La climatisation est réversible : elle rafraîchit la pièce en été et la réchauffe quand il fait plus frais. Il y a aussi un chauffage électrique.</p>
          </div>
          <div className="photo-row mt-7">
            <PhotoFigure photo={PHOTOS.canape} priority sizes="(min-width: 1408px) 660px, (min-width: 640px) 50vw, 100vw" />
            <PhotoFigure photo={PHOTOS.television} sizes="(min-width: 1408px) 660px, (min-width: 640px) 50vw, 100vw" />
          </div>
        </section>

        {/* Cuisine : la photo va jusqu'au bord de l'écran. */}
        <section className="bg-tint lg:grid lg:grid-cols-2 lg:items-center">
          <PhotoFigure photo={PHOTOS.cuisine} sizes="(min-width: 1024px) 50vw, 100vw" className="lg:order-2 [&_button]:rounded-none" captionClassName="hidden" />
          <Reveal className="px-[clamp(1rem,0.25rem+3vw,3rem)] pt-7 pb-11 lg:ml-auto lg:w-full lg:max-w-[44rem] lg:py-12 lg:pr-16">
            <h2 className="section-title">La cuisine</h2>
            <div className="reading mt-4">
              <p>La cuisine dispose de tout le nécessaire pour préparer vos repas : four, plaques de cuisson, lave-vaisselle et réfrigérateur-congélateur. La vaisselle est sur place, avec une cafetière et une bouilloire pour le matin.</p>
              <p>Le plan de travail donne sur le salon. Celui qui cuisine reste avec les autres.</p>
            </div>
          </Reveal>
        </section>

        {/* Chambres */}
        <section className="wrap band">
          <Reveal className="grid gap-x-14 gap-y-4 lg:grid-cols-12">
            <h2 className="section-title lg:col-span-5">Les trois chambres</h2>
            <div className="reading lg:col-span-7">
              <p>La chambre parentale a un grand lit double, une applique de chaque côté et des rangements.</p>
              <p>Les deux autres chambres ont chacune deux lits simples, une liseuse par lit et un placard en hauteur. Elles conviennent aussi bien à des enfants qu&apos;à des amis.</p>
            </div>
          </Reveal>
          <div className="photo-row photo-trio mt-7">
            <PhotoFigure photo={PHOTOS.parentale} sizes="(min-width: 1408px) 430px, (min-width: 640px) 33vw, 100vw" />
            <PhotoFigure photo={PHOTOS.jumelle1} sizes="(min-width: 1408px) 430px, (min-width: 640px) 33vw, 50vw" />
            <PhotoFigure photo={PHOTOS.jumelle2} sizes="(min-width: 1408px) 430px, (min-width: 640px) 33vw, 50vw" />
          </div>
        </section>

        {/* Terrasse */}
        <section className="bg-tint">
          <div className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <h2 className="section-title">La terrasse</h2>
              <p className="reading mt-4">Elle est en bois, surélevée, avec des arbres tout autour. Vous y trouverez un salon d&apos;extérieur et un parasol. Dès qu&apos;il fait beau, on peut y prendre tous les repas.</p>
            </Reveal>
            <PhotoFigure photo={PHOTOS.exterieur} sizes="(min-width: 1408px) 750px, (min-width: 1024px) 56vw, 100vw" className="lg:col-span-7" />
          </div>
        </section>
      </PhotoViewer>

      {/* Équipements */}
      <section id="equipements" className="wrap band grid gap-x-14 gap-y-7 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <h2 className="section-title">Ce que vous trouverez sur place</h2>
          <p className="reading mt-4">Il vous manque une information avant de faire vos valises ? <Link href="/#contact" className="link">Demandez-nous</Link>.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/reservation" className="btn btn-primary">Choisir mes dates</Link>
            <Link href="/galerie" className="btn btn-outline">Toutes les photos</Link>
          </div>
        </Reveal>
        <dl className="space-y-5 lg:col-span-7">
          {EQUIPMENT.map(({ title, text }) => (
            <div key={title} className="grid gap-x-8 sm:grid-cols-[9rem_1fr]">
              <dt className="font-serif text-xl text-forest">{title}</dt>
              <dd className="text-[1.0625rem] leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
