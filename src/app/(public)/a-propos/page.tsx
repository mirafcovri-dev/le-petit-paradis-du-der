import type { Metadata } from "next";
import Link from "next/link";
import { PhotoFigure, PhotoViewer } from "@/components/gallery/photo-viewer";
import { PageHeader } from "@/components/layout/page-header";
import { Reveal } from "@/components/ui/reveal";
import { SmartImage } from "@/components/ui/smart-image";
import { GALLERY, ILLUSTRATION, PHOTOS } from "@/config/photos";

export const metadata: Metadata = {
  title: "À propos de nous",
  description: "Nous sommes les propriétaires du Petit Paradis du Der. Nous louons nous-mêmes notre mobil-home de Larzicourt, près du Lac du Der, en famille ou entre amis.",
  alternates: { canonical: "/a-propos" },
};

export default function AboutPage() {
  return (
    <div data-ambiance="foyer">
      <PageHeader title="À propos">
        <p>Le Petit Paradis du Der, c&apos;est notre mobil-home. Nous le louons nous-mêmes.</p>
      </PageHeader>

      <PhotoViewer photos={GALLERY}>
        <section className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="section-title">Pourquoi nous le louons</h2>
            <div className="reading mt-4">
              <p>Nous proposons notre mobil-home à la location pour que d&apos;autres puissent profiter du Lac du Der, de la nature et des activités autour.</p>
              <p>L&apos;endroit est arboré et convient bien pour passer quelques jours au calme, en famille ou entre amis.</p>
            </div>
          </div>
          <PhotoFigure photo={PHOTOS.terrasse} priority sizes="(min-width: 1408px) 750px, (min-width: 1024px) 56vw, 100vw" className="lg:col-span-7" />
        </section>

        <section className="bg-tint">
          <div className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
            <PhotoFigure photo={PHOTOS.salon} sizes="(min-width: 1024px) 45vw, 100vw" className="max-lg:order-2 lg:col-span-6" />
            <Reveal className="lg:col-span-6">
              <h2 className="section-title">Vous avez affaire à nous</h2>
              <div className="reading mt-4">
                <p>Vous nous parlez directement, du premier message jusqu&apos;à votre départ. Quand vous envoyez une demande de réservation, c&apos;est nous qui la lisons et qui vous répondons.</p>
                <p>Si vous avez une question avant le séjour, écrivez-nous : nous ferons notre possible pour vous répondre rapidement.</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/#contact" className="btn btn-primary">Nous écrire</Link>
                <Link href="/le-mobil-home" className="btn btn-outline">Visiter le mobil-home</Link>
              </div>
            </Reveal>
          </div>
        </section>
      </PhotoViewer>

      <section className="wrap band">
        <Reveal>
          <figure className="mx-auto max-w-3xl">
            <SmartImage photo={ILLUSTRATION} sizes="(min-width: 800px) 768px, 100vw" className="h-auto w-full rounded-card" />
            <figcaption className="caption text-center">Un dessin, et non une photo du logement ou de sa vue.</figcaption>
          </figure>
        </Reveal>
      </section>
    </div>
  );
}
