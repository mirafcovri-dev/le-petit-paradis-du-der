import { Check, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AvailabilityPlanner } from "@/components/booking/availability-planner";
import { QuickSearch } from "@/components/booking/quick-search";
import { Gallery } from "@/components/gallery/gallery";
import { ContactForm } from "@/components/home/contact-form";
import { LocationMap } from "@/components/home/location-map";
import { StructuredData } from "@/components/home/structured-data";
import { SmartImage } from "@/components/ui/smart-image";
import { GALLERY, ILLUSTRATION, PHOTOS } from "@/config/photos";
import { SITE } from "@/config/site";
import { AMENITIES, ROOMS } from "@/content/home";
import { LAKE_TOPICS } from "@/content/lake";
import { getPublicCalendar } from "@/services/availability";
import { getSettings } from "@/services/settings";

export const metadata = { alternates: { canonical: "/" } };

const BADGES = ["Réservation directe, sans commission", "3 chambres, jusqu'à 6 personnes", "Climatisation réversible", "Grande terrasse en bois"];

export default async function HomePage() {
  const [calendar, settings] = await Promise.all([getPublicCalendar(), getSettings()]);
  const { contactEmail, contactPhone, maxGuests } = settings;

  return (
    <>
      <StructuredData />

      {/* Hero */}
      <section className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-forest-deep text-white">
        <SmartImage photo={PHOTOS.exterieur} fill priority quality={60} sizes="(max-aspect-ratio: 1/1) 70vh, 100vw" className="-z-20 object-[62%_72%] lg:object-[50%_74%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(16_38_30/0.62)_0%,rgb(16_38_30/0.5)_45%,rgb(16_38_30/0.12)_72%,rgb(16_38_30/0.55)_100%)] lg:bg-[linear-gradient(100deg,rgb(16_38_30/0.86)_0%,rgb(16_38_30/0.6)_38%,rgb(16_38_30/0.08)_66%),linear-gradient(to_bottom,rgb(16_38_30/0.5)_0%,transparent_22%)]" />
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-20 pb-4 sm:px-6 lg:pt-32 lg:pb-8">
          <div className="hero-in max-w-2xl lg:my-auto">
            <p className="flex items-center gap-2 font-medium max-sm:text-[0.9375rem]">
              <MapPin aria-hidden className="size-4 shrink-0" />
              Presqu&apos;île de Larzicourt, PRL de la Forêt
            </p>
            <h1 className="mt-3 font-serif text-[clamp(2.375rem,1.5rem+4.2vw,4.75rem)] leading-[1.04] tracking-tight">{SITE.name}</h1>
            <p className="mt-4 font-serif text-xl leading-snug sm:text-2xl">Votre parenthèse de nature au Lac du Der</p>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-white/95 max-sm:hidden">
              Un mobil-home chaleureux, niché au cœur de la forêt, pour profiter pleinement de vos vacances à six.
            </p>
            <ul className="mt-5 grid gap-x-6 gap-y-1.5 sm:mt-6 sm:grid-cols-2 sm:gap-y-2">
              {BADGES.map((badge) => (
                <li key={badge} className="flex items-center gap-2.5 font-medium">
                  <Check aria-hidden className="size-5 shrink-0 text-[#f0c274]" />
                  {badge}
                </li>
              ))}
            </ul>
          </div>
          <div className="hero-in mt-auto pt-32 sm:pt-40 [animation-delay:120ms] lg:pt-10">
            <QuickSearch calendar={calendar} maxGuests={maxGuests} />
          </div>
        </div>
      </section>

      {/* Le mobil-home */}
      <section id="mobil-home" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:pt-28">
        <div className="reveal max-w-3xl">
          <h2 className="section-title">Un mobil-home pour six, au calme sous les arbres</h2>
          <p className="mt-5 text-lg leading-relaxed">
            Trois chambres, une pièce de vie lumineuse et une grande terrasse : tout est là pour passer de vraies vacances ensemble, au bord du Lac du Der. La forêt commence au pied de la terrasse.
          </p>
        </div>
        <div className="mt-14 space-y-16 lg:mt-20 lg:space-y-28">
          {ROOMS.map((room, i) => {
            const [main, second] = room.photos;
            const portrait = main.height > main.width;
            return (
              <article key={room.title} className="grid items-center gap-7 lg:grid-cols-12 lg:gap-14">
                <div className={`reveal lg:col-span-7 ${i % 2 ? "lg:order-2" : ""}`}>
                  <div className={`grid gap-3 ${second ? (portrait ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-[1.75fr_1fr]") : ""} ${portrait && !second ? "mx-auto max-w-md" : ""}`}>
                    {room.photos.map((photo, n) => (
                      <div key={photo.name} className={`relative overflow-hidden rounded-card bg-sand ${portrait ? "aspect-[3/4]" : second && n === 1 ? "max-sm:aspect-[16/9] sm:h-full" : "aspect-[4/3]"}`}>
                        <SmartImage photo={photo} fill sizes={second ? "(min-width: 1024px) 34vw, (min-width: 640px) 60vw, 100vw" : "(min-width: 1024px) 55vw, 100vw"} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <h3 className="font-serif text-2xl text-forest-deep lg:text-3xl">{room.title}</h3>
                  <p className="mt-4 text-lg leading-relaxed">{room.text}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {room.facts.map((fact) => (
                      <li key={fact} className="rounded-full bg-sand px-3.5 py-1.5 text-[0.9375rem] font-medium">{fact}</li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Galerie */}
      <section id="galerie" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:pt-32">
        <h2 className="section-title">La visite en images</h2>
        <p className="mt-3 text-lg text-muted">Des photos du logement, prises sur place.</p>
        <div className="mt-8">
          <Gallery photos={GALLERY} layout="mosaic" />
        </div>
      </section>

      {/* Équipements */}
      <section id="equipements" className="mt-20 bg-sand py-20 lg:mt-32 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="section-title max-w-2xl">Tout est prévu, il ne manque que vos valises</h2>
          <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {AMENITIES.map((group) => (
              <div key={group.title}>
                <h3 className="border-b-2 border-wood/40 pb-3 font-serif text-xl text-forest-deep">{group.title}</h3>
                <ul className="mt-2">
                  {group.items.map(({ icon: Icon, label }) => (
                    <li key={label} className="flex items-center gap-3 py-2">
                      <Icon aria-hidden strokeWidth={1.6} className="size-6 shrink-0 text-wood" />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lac du Der */}
      <section id="lac-du-der" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:pt-28">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="section-title">Le Lac du Der, de la plage aux grues cendrées</h2>
            <p className="mt-5 text-lg leading-relaxed">
              À cheval sur la Marne et la Haute-Marne, le Lac du Der est l&apos;un des plus grands lacs artificiels d&apos;Europe. On s&apos;y baigne en été, on en fait le tour à vélo, et l&apos;on vient de loin, dès l&apos;automne, pour y voir passer les grues.
            </p>
            <Link href="/lac-du-der" className="btn btn-outline mt-7">Préparer vos visites</Link>
          </div>
          <figure className="reveal">
            <SmartImage photo={ILLUSTRATION} sizes="(min-width: 1024px) 50vw, 100vw" className="h-auto w-full rounded-card" />
            <figcaption className="mt-2 text-sm text-muted">Illustration : ce dessin n&apos;est pas une photo du logement ni de sa vue.</figcaption>
          </figure>
        </div>
        <ul className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {LAKE_TOPICS.slice(0, 6).map(({ icon: Icon, title, short }) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lake-soft text-[#2f5a6d]"><Icon aria-hidden strokeWidth={1.7} /></span>
              <div>
                <h3 className="font-serif text-lg text-forest-deep">{title}</h3>
                <p className="mt-1 leading-relaxed text-muted">{short}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-16">
          <h3 className="font-serif text-2xl text-forest-deep">Où se trouve le mobil-home ?</h3>
          <p className="mt-2 max-w-3xl text-lg">
            Au PRL de la Forêt, sur la presqu&apos;île de Larzicourt ({SITE.postalCode}), dans la Marne. L&apos;adresse exacte et l&apos;itinéraire sont transmis avec la confirmation du séjour.
          </p>
          <div className="mt-6"><LocationMap /></div>
        </div>
      </section>

      {/* Disponibilités */}
      <section id="disponibilites" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:pt-32">
        <h2 className="section-title max-w-3xl">Réservez directement auprès des propriétaires</h2>
        <p className="mt-4 mb-9 max-w-2xl text-lg">Un échange simple, transparent et sans commission de plateforme. Le prix affiché est détaillé, sans frais caché.</p>
        <AvailabilityPlanner calendar={calendar} maxGuests={maxGuests} />
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:gap-20 lg:py-32">
        <div>
          <h2 className="section-title">Une question avant de réserver ?</h2>
          <p className="mt-4 text-lg leading-relaxed">Écrivez aux propriétaires : ce sont eux qui vous répondent, et ils connaissent bien les lieux.</p>
          {(contactPhone || contactEmail) && (
            <p className="mt-6 flex flex-col items-start gap-2 text-lg font-medium">
              {contactPhone && <a className="link" href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`}>{contactPhone}</a>}
              {contactEmail && <a className="link break-all" href={`mailto:${contactEmail}`}>{contactEmail}</a>}
            </p>
          )}
          <Image src="/icon.svg" alt="" width={56} height={56} unoptimized className="mt-8 max-lg:hidden" />
        </div>
        <div className="card relative overflow-hidden p-5 shadow-soft sm:p-8"><ContactForm /></div>
      </section>
    </>
  );
}
