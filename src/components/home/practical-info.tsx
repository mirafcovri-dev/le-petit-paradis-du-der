import Link from "next/link";
import type { ReactNode } from "react";
import { LocationMap } from "@/components/home/location-map";
import { Reveal } from "@/components/ui/reveal";
import { SITE } from "@/config/site";
import type { getSettings } from "@/services/settings";

type Settings = Pick<Awaited<ReturnType<typeof getSettings>>, "nearbyShops" | "parkingInfo" | "stayTimesConfirmed" | "checkInTime" | "checkOutTime">;

const hour = (time: string) => time.replace(/^0/, "").replace(":", " h ").replace(/ h 00$/, " h");

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Reveal>
      <h2 className="font-serif text-2xl text-forest lg:text-[1.75rem]">{title}</h2>
      <div className="reading mt-2">{children}</div>
    </Reveal>
  );
}

/** Commerces, stationnement et horaires viennent de /admin/parametres. Rien n'est supposé s'ils manquent. */
export function PracticalInfo({ settings: s }: { settings: Settings }) {
  return (
    <>
      <section className="wrap band grid items-center gap-x-14 gap-y-7 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="section-title">Où se trouve le mobil-home</h2>
          <div className="reading mt-4">
            <p>Il est au PRL de la Forêt, sur la presqu&apos;île de Larzicourt ({SITE.postalCode}), dans la Marne. Nous vous envoyons l&apos;adresse exacte une fois le séjour confirmé.</p>
            <p>Le Lac du Der est à proximité. Sur place, on peut marcher en forêt, faire du vélo ou aller à la plage. <Link href="/lac-du-der" className="link">Voir nos idées de sorties</Link></p>
          </div>
        </div>
        <div className="lg:col-span-7"><LocationMap /></div>
      </section>

      <section className="bg-tint">
        <div className={`wrap band grid gap-x-14 gap-y-9 md:grid-cols-2 ${s.parkingInfo ? "" : "lg:grid-cols-3"}`}>
          <Topic title="Arrivée et départ">
            {s.stayTimesConfirmed ? (
              <p>Vous pouvez arriver à partir de {hour(s.checkInTime)}. Le jour du départ, le logement est à libérer avant {hour(s.checkOutTime)}. Si ces heures vous posent problème, parlez-nous-en.</p>
            ) : (
              <p>Nous convenons ensemble de l&apos;heure d&apos;arrivée et de l&apos;heure de départ avant votre séjour. Si vous avez une contrainte, dites-le-nous dans votre message.</p>
            )}
          </Topic>
          <Topic title="Commerces">
            {s.nearbyShops ? (
              <p className="whitespace-pre-line">{s.nearbyShops}</p>
            ) : (
              <p>Pour l&apos;alimentation, la boulangerie ou la pharmacie, il y a des commerces dans les communes autour du lac. Les horaires changent selon la saison : posez-nous la question avant de venir, nous vous dirons où aller.</p>
            )}
          </Topic>
          {s.parkingInfo && <Topic title="Stationnement"><p className="whitespace-pre-line">{s.parkingInfo}</p></Topic>}
          <Topic title="Dans vos valises">
            <p>La vaisselle, la cafetière et la bouilloire sont sur place, tout comme le salon d&apos;extérieur et le parasol. <Link href="/le-mobil-home#equipements" className="link">Voir tous les équipements</Link></p>
          </Topic>
        </div>
      </section>
    </>
  );
}
