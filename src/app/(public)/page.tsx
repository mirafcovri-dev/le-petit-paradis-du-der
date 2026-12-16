import Link from "next/link";
import { AvailabilityPlanner } from "@/components/booking/availability-planner";
import { QuickSearch } from "@/components/booking/quick-search";
import { PhotoFigure, PhotoViewer } from "@/components/gallery/photo-viewer";
import { ContactForm } from "@/components/home/contact-form";
import { StructuredData } from "@/components/home/structured-data";
import { LakeScene } from "@/components/illustrations/scenes";
import { Reveal } from "@/components/ui/reveal";
import { SmartImage } from "@/components/ui/smart-image";
import { GALLERY, PHOTOS } from "@/config/photos";
import { getPublicCalendar } from "@/services/availability";
import { getSettings } from "@/services/settings";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [calendar, { contactEmail, contactPhone, maxGuests }] = await Promise.all([getPublicCalendar(), getSettings()]);

  return (
    <PhotoViewer photos={GALLERY}>
      <StructuredData />

      {/* Ouverture : la présentation à gauche, la photo jusqu'au bord de l'écran, les dates à cheval sur le bas. */}
      <section className="bg-tint lg:grid lg:min-h-[min(40rem,calc(100svh-9rem))] lg:grid-cols-[max(41.6667%,50%-7.3333rem)_minmax(0,1fr)]">
        <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:order-2 lg:aspect-auto">
          <SmartImage photo={PHOTOS.exterieur} fill priority quality={60} sizes="(min-width: 1024px) 58vw, 100vw" className="object-[60%_78%]" />
        </div>
        <div className="flex flex-col justify-center px-[clamp(1rem,0.25rem+3vw,3rem)] pt-8 pb-14 sm:pt-10 lg:ml-auto lg:w-full lg:max-w-[36.6667rem] lg:pr-12 lg:pb-24">
          <h1 className="page-title">Notre <span className="whitespace-nowrap">mobil-home</span> à&nbsp;louer au Lac&nbsp;du&nbsp;Der, à&nbsp;Larzicourt</h1>
          <p className="reading mt-5">
            Nous vous proposons notre mobil-home pour quelques jours au calme, au milieu des arbres et à proximité du lac. Il a trois chambres et six personnes peuvent y dormir.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/le-mobil-home" className="btn btn-primary">Visiter le mobil-home</Link>
            <Link href="/galerie" className="btn btn-outline">Voir les photos</Link>
          </div>
        </div>
      </section>
      <div className="wrap relative z-10 -mt-7 lg:-mt-11">
        <div className="rounded-card bg-paper p-3 shadow-soft sm:p-4"><QuickSearch calendar={calendar} maxGuests={maxGuests} /></div>
      </div>

      {/* Le logement en bref : une grande photo, puis trois pièces. La visite complète est sur /le-mobil-home. */}
      <section id="mobil-home" className="wrap band">
        <div className="grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
          <PhotoFigure photo={PHOTOS.salon} sizes="(min-width: 1408px) 750px, (min-width: 1024px) 58vw, 100vw" className="lg:col-span-7" />
          <Reveal className="max-lg:order-first lg:col-span-5">
            <h2 className="section-title">Le mobil-home</h2>
            <div className="reading mt-4">
              <p>Le salon est ouvert sur la cuisine. Il y a une chambre avec un grand lit, deux chambres avec deux lits simples et une terrasse en bois à l&apos;extérieur.</p>
              <p>Les six couchages sont de vrais lits : personne ne dort sur le canapé.</p>
            </div>
            <p className="reading mt-5"><Link href="/le-mobil-home" className="link">Visiter le mobil-home pièce par pièce</Link></p>
          </Reveal>
        </div>
        <div className="photo-row photo-trio mt-9 lg:mt-12">
          <PhotoFigure photo={PHOTOS.cuisine} sizes="(min-width: 1408px) 620px, (min-width: 640px) 47vw, 100vw" />
          <PhotoFigure photo={PHOTOS.parentale} sizes="(min-width: 640px) 27vw, 50vw" />
          <PhotoFigure photo={PHOTOS.jumelle1} sizes="(min-width: 640px) 27vw, 50vw" />
        </div>
      </section>

      {/* Disponibilités */}
      <section id="disponibilites" className="bg-tint">
        <div className="wrap band">
          <Reveal className="mb-7 lg:mb-9">
            <h2 className="section-title">Les dates et les prix</h2>
            <p className="reading mt-3 max-w-[46rem]!">Choisissez vos dates pour voir le prix du séjour. Vous nous envoyez votre demande, et nous vous répondons nous-mêmes. Il n&apos;y a rien à payer à ce moment-là, ni de commission de plateforme.</p>
          </Reveal>
          <AvailabilityPlanner calendar={calendar} maxGuests={maxGuests} />
        </div>
      </section>

      {/* Le lac, dans les teintes de sa page */}
      <section id="lac-du-der" data-ambiance="lac">
        <div className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <h2 className="section-title">Autour du Lac du Der</h2>
            <p className="reading mt-4">L&apos;été, on y vient surtout pour les plages. Le reste de l&apos;année, c&apos;est plus calme, et l&apos;on profite du vélo, de la forêt, des villages et des grues cendrées qui font halte sur le lac.</p>
            <Link href="/lac-du-der" className="btn btn-primary mt-6">Nos idées de sorties</Link>
          </Reveal>
          <Reveal className="overflow-hidden rounded-card lg:col-span-7">
            <LakeScene align="xMidYMax" className="aspect-[16/11] w-full sm:aspect-[16/8]" />
          </Reveal>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="bg-sand">
        <div className="wrap band grid gap-x-14 gap-y-7 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <h2 className="section-title">Nous contacter</h2>
            <div className="reading mt-4">
              <p>Le logement, les dates, la région : posez-nous votre question, même si vous n&apos;avez pas encore décidé de venir. C&apos;est <Link href="/a-propos" className="link">nous, les propriétaires</Link>, qui vous répondons.</p>
              <p>Pour l&apos;accès, l&apos;arrivée et les commerces, regardez aussi les <Link href="/infos-pratiques" className="link">infos pratiques</Link>.</p>
            </div>
            {(contactPhone || contactEmail) && (
              <p className="mt-5 flex flex-col items-start gap-1 text-lg font-medium">
                {contactPhone && <a className="link py-1" href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`}>{contactPhone}</a>}
                {contactEmail && <a className="link py-1 break-all" href={`mailto:${contactEmail}`}>{contactEmail}</a>}
              </p>
            )}
          </Reveal>
          <div className="relative overflow-hidden rounded-card bg-paper p-4 sm:p-7 lg:col-span-7"><ContactForm /></div>
        </div>
      </section>
    </PhotoViewer>
  );
}
