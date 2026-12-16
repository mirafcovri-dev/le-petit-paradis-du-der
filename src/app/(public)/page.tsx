import Link from "next/link";
import { AvailabilityPlanner } from "@/components/booking/availability-planner";
import { QuickSearch } from "@/components/booking/quick-search";
import { PhotoFigure, PhotoViewer } from "@/components/gallery/photo-viewer";
import { ContactForm } from "@/components/home/contact-form";
import { PracticalInfo } from "@/components/home/practical-info";
import { StructuredData } from "@/components/home/structured-data";
import { SmartImage } from "@/components/ui/smart-image";
import { GALLERY, ILLUSTRATION, PHOTOS } from "@/config/photos";
import { LAKE_IDEAS } from "@/content/home";
import { getPublicCalendar } from "@/services/availability";
import { getSettings } from "@/services/settings";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [calendar, settings] = await Promise.all([getPublicCalendar(), getSettings()]);
  const { contactEmail, contactPhone, maxGuests } = settings;

  return (
    <PhotoViewer photos={GALLERY}>
      <StructuredData />

      {/* Ouverture : la photo d'un côté, la présentation de l'autre, puis les dates. */}
      <section className="bg-forest text-white lg:grid lg:min-h-[min(37rem,calc(100svh-11rem))] lg:grid-cols-[max(41.6667%,50%-7.3333rem)_minmax(0,1fr)]">
        <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:order-2 lg:aspect-auto">
          <SmartImage photo={PHOTOS.exterieur} fill priority quality={60} sizes="(min-width: 1024px) 58vw, 100vw" className="object-[60%_78%]" />
        </div>
        <div className="flex flex-col justify-center px-[clamp(1rem,0.25rem+3vw,3rem)] py-8 sm:py-10 lg:ml-auto lg:w-full lg:max-w-[36.6667rem] lg:pr-12">
          <h1 className="font-serif text-[clamp(2.25rem,1.55rem+2.6vw,3.625rem)] leading-[1.04] tracking-[-0.015em]">Notre <span className="whitespace-nowrap">mobil-home</span> à louer au Lac du Der, à Larzicourt</h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-white/90">
            Nous vous proposons notre mobil-home pour quelques jours au calme, au milieu des arbres et à proximité du lac. Il a trois chambres et six personnes peuvent y dormir.
          </p>
          <Link href="/galerie" className="btn btn-light mt-7 self-start">Voir les photos</Link>
        </div>
      </section>
      <div className="border-t-4 border-b border-t-wood border-b-sand-deep bg-sand">
        <div className="wrap py-3 lg:py-4"><QuickSearch calendar={calendar} maxGuests={maxGuests} /></div>
      </div>

      {/* Présentation et salon */}
      <section id="mobil-home" className="wrap band">
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="section-title">Le mobil-home</h2>
            <div className="reading mt-4">
              <p>C&apos;est un mobil-home IRM, installé au PRL de la Forêt, sur la presqu&apos;île de Larzicourt. La cuisine est ouverte sur le salon. Il y a une chambre avec un grand lit, deux chambres avec deux lits simples, et une terrasse en bois à l&apos;extérieur.</p>
              <p>Les six couchages sont de vrais lits : personne ne dort sur le canapé.</p>
            </div>
            <PhotoFigure photo={PHOTOS.television} sizes="(min-width: 1024px) 38vw, 100vw" className="mt-8 max-lg:hidden" />
          </div>
          <div className="lg:col-span-7">
            <PhotoFigure photo={PHOTOS.salon} sizes="(min-width: 1408px) 800px, (min-width: 1024px) 58vw, 100vw" />
            <h3 className="mt-6 font-serif text-2xl text-forest">Le salon</h3>
            <div className="reading mt-2">
              <p>On tient à plusieurs sur le canapé d&apos;angle, face à la télévision. La climatisation est réversible : elle rafraîchit la pièce en été et la réchauffe quand il fait plus frais. Il y a aussi un chauffage électrique.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Cuisine : la photo va jusqu'au bord de l'écran. */}
      <section className="bg-sand lg:grid lg:grid-cols-2 lg:items-center">
        <PhotoFigure photo={PHOTOS.cuisine} sizes="(min-width: 1024px) 50vw, 100vw" className="[&_button]:rounded-none" captionClassName="hidden" />
        <div className="px-[clamp(1rem,0.25rem+3vw,3rem)] pt-6 pb-11 lg:max-w-[44rem] lg:py-12 lg:pl-16">
          <h2 className="section-title">La cuisine</h2>
          <div className="reading mt-4">
            <p>La cuisine dispose de tout le nécessaire pour préparer vos repas : four, plaques de cuisson, lave-vaisselle et réfrigérateur-congélateur. La vaisselle est sur place, avec une cafetière et une bouilloire pour le matin.</p>
            <p>Le plan de travail donne sur le salon. Celui qui cuisine reste avec les autres.</p>
          </div>
        </div>
      </section>

      {/* Chambres */}
      <section className="wrap band">
        <div className="grid items-end gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8">
          <PhotoFigure photo={PHOTOS.parentale} sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw" className="sm:row-span-2 lg:col-span-5" />
          <div className="max-sm:order-first sm:self-start lg:col-span-7">
            <h2 className="section-title">Les trois chambres</h2>
            <div className="reading mt-4">
              <p>La chambre parentale a un grand lit double, une applique de chaque côté et des rangements.</p>
              <p>Les deux autres chambres ont chacune deux lits simples, une liseuse par lit et un placard en hauteur. Elles conviennent aussi bien à des enfants qu&apos;à des amis.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:col-span-7 lg:gap-8">
            <PhotoFigure photo={PHOTOS.jumelle1} sizes="(min-width: 1024px) 28vw, (min-width: 640px) 25vw, 50vw" />
            <PhotoFigure photo={PHOTOS.jumelle2} sizes="(min-width: 1024px) 28vw, (min-width: 640px) 25vw, 50vw" />
          </div>
        </div>
      </section>

      {/* Terrasse */}
      <section className="bg-forest text-white">
        <div className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="section-title text-white!">La terrasse</h2>
            <div className="reading mt-4 text-white/90">
              <p>Elle est en bois, surélevée, avec des arbres tout autour. Vous y trouverez un salon d&apos;extérieur et un parasol. Dès qu&apos;il fait beau, on peut y prendre tous les repas.</p>
            </div>
            <Link href="/galerie" className="btn btn-ghost mt-6">Voir toutes les photos</Link>
          </div>
          <PhotoFigure photo={PHOTOS.terrasse} sizes="(min-width: 1408px) 650px, (min-width: 1024px) 48vw, 100vw" className="lg:col-span-6 lg:col-start-7" captionClassName="text-white/80!" />
        </div>
      </section>

      {/* Disponibilités */}
      <section id="disponibilites" className="bg-sand">
        <div className="wrap band">
          <div className="mb-7 grid gap-x-14 gap-y-3 lg:grid-cols-12">
            <h2 className="section-title lg:col-span-5">Les dates et les prix</h2>
            <p className="reading lg:col-span-7">Choisissez vos dates pour voir le prix du séjour. Vous nous envoyez votre demande, et nous vous répondons nous-mêmes. Il n&apos;y a rien à payer à ce moment-là, ni de commission de plateforme.</p>
          </div>
          <AvailabilityPlanner calendar={calendar} maxGuests={maxGuests} />
        </div>
      </section>

      {/* Lac du Der */}
      <section id="lac-du-der" className="bg-lake text-white">
        <div className="wrap band grid gap-x-14 gap-y-9 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="section-title text-white!">Autour du Lac du Der</h2>
            <p className="reading mt-4 text-white/90">Le lac s&apos;étend entre la Marne et la Haute-Marne. L&apos;été, on y vient surtout pour les plages. Le reste de l&apos;année, c&apos;est plus calme, et l&apos;on profite du vélo, de la forêt et des oiseaux.</p>
            <dl className="mt-7 grid gap-x-10 gap-y-5 sm:grid-cols-2">
              {LAKE_IDEAS.map(({ title, text }) => (
                <div key={title}>
                  <dt className="font-serif text-xl">{title}</dt>
                  <dd className="mt-1 leading-relaxed text-white/90">{text}</dd>
                </div>
              ))}
            </dl>
            <Link href="/lac-du-der" className="btn btn-ghost mt-8">Nos idées de sorties</Link>
          </div>
          <figure className="self-center lg:col-span-5">
            <SmartImage photo={ILLUSTRATION} sizes="(min-width: 1024px) 40vw, 100vw" className="h-auto w-full rounded-photo" />
            <figcaption className="caption text-white/80!">Un dessin, et non une photo du logement ou de sa vue.</figcaption>
          </figure>
        </div>
      </section>

      <PracticalInfo settings={settings} />

      {/* À propos */}
      <section id="a-propos" className="bg-sand">
        <div className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
          <PhotoFigure photo={PHOTOS.canape} sizes="(min-width: 1024px) 45vw, 100vw" className="max-lg:order-2 lg:col-span-6" />
          <div className="lg:col-span-6">
            <h2 className="section-title">À propos</h2>
            <div className="reading mt-4">
              <p>Nous proposons notre mobil-home à la location pour que d&apos;autres puissent profiter du Lac du Der, de la nature et des activités autour. L&apos;endroit est arboré et convient bien pour passer quelques jours au calme, en famille ou entre amis.</p>
              <p>Vous avez directement affaire à nous, du premier message jusqu&apos;à votre départ. Si vous avez une question avant le séjour, écrivez-nous : nous ferons notre possible pour vous répondre rapidement.</p>
            </div>
            <Link href="#contact" className="btn btn-primary mt-6">Nous écrire</Link>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="wrap band grid gap-x-14 gap-y-7 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="section-title">Nous contacter</h2>
          <p className="reading mt-4">Le logement, les dates, la région : posez-nous votre question, même si vous n&apos;avez pas encore décidé de venir.</p>
          {(contactPhone || contactEmail) && (
            <p className="mt-5 flex flex-col items-start gap-1 text-lg font-medium">
              {contactPhone && <a className="link py-1" href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`}>{contactPhone}</a>}
              {contactEmail && <a className="link py-1 break-all" href={`mailto:${contactEmail}`}>{contactEmail}</a>}
            </p>
          )}
        </div>
        <div className="relative overflow-hidden lg:col-span-7"><ContactForm /></div>
      </section>
    </PhotoViewer>
  );
}
