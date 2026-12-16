import Link from "next/link";
import type { ReactNode } from "react";
import { LocationMap } from "@/components/home/location-map";
import { SITE } from "@/config/site";
import { EQUIPMENT } from "@/content/home";
import type { getSettings } from "@/services/settings";

type Settings = Pick<Awaited<ReturnType<typeof getSettings>>, "nearbyShops" | "parkingInfo" | "stayTimesConfirmed" | "checkInTime" | "checkOutTime">;

const hour = (time: string) => time.replace(/^0/, "").replace(":", " h ").replace(/ h 00$/, " h");

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-serif text-2xl text-forest">{title}</h3>
      <div className="reading mt-2 space-y-3">{children}</div>
    </div>
  );
}

/** Commerces, stationnement et horaires viennent de /admin/parametres. Rien n'est supposé s'ils manquent. */
export function PracticalInfo({ settings: s }: { settings: Settings }) {
  return (
    <section id="infos-pratiques" className="wrap band">
      <h2 className="section-title">Infos pratiques</h2>
      <div className="mt-6 grid gap-x-14 gap-y-9 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-5">
          <Topic title="Accès et environnement">
            <p>Le mobil-home se trouve au PRL de la Forêt, sur la presqu&apos;île de Larzicourt ({SITE.postalCode}), dans la Marne. Nous vous envoyons l&apos;adresse exacte une fois le séjour confirmé.</p>
            <p>Le Lac du Der est à proximité. Sur place, on peut marcher en forêt, faire du vélo ou aller à la plage. <Link href="/lac-du-der" className="link">Voir nos idées de sorties</Link></p>
          </Topic>
          <Topic title="Arrivée et départ">
            {s.stayTimesConfirmed ? (
              <p>Vous pouvez arriver à partir de {hour(s.checkInTime)}. Le jour du départ, le logement est à libérer avant {hour(s.checkOutTime)}. Si ces heures vous posent problème, parlez-nous-en.</p>
            ) : (
              <p>Nous convenons ensemble de l&apos;heure d&apos;arrivée et de l&apos;heure de départ avant votre séjour. Si vous avez une contrainte, dites-le-nous dans votre message.</p>
            )}
          </Topic>
        </div>
        <div className="lg:col-span-7"><LocationMap /></div>
        <div className="space-y-8 lg:col-span-5">
          <Topic title="Commerces">
            {s.nearbyShops ? (
              <p className="whitespace-pre-line">{s.nearbyShops}</p>
            ) : (
              <p>Pour l&apos;alimentation, la boulangerie ou la pharmacie, il y a des commerces dans les communes autour du lac. Les horaires changent selon la saison : posez-nous la question avant de venir, nous vous dirons où aller.</p>
            )}
          </Topic>
          {s.parkingInfo && <Topic title="Stationnement"><p className="whitespace-pre-line">{s.parkingInfo}</p></Topic>}
        </div>
        <div id="equipements" className="lg:col-span-7">
          <h3 className="font-serif text-2xl text-forest">Équipements sur place</h3>
          <dl className="mt-2 border-b border-sand-deep">
            {EQUIPMENT.map(({ title, text }) => (
              <div key={title} className="grid gap-x-6 border-t border-sand-deep py-3 sm:grid-cols-[9rem_1fr]">
                <dt className="font-semibold text-forest">{title}</dt>
                <dd className="leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
