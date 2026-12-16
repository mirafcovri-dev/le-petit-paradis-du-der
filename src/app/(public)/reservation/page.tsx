import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/booking-flow";
import { canArrive, canDepart } from "@/lib/availability/selection";
import { isIsoDate } from "@/lib/dates";
import { getPublicCalendar } from "@/services/availability";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Réserver votre séjour",
  description: "Vérifiez les disponibilités du mobil-home au Lac du Der, calculez le prix de votre séjour et envoyez votre demande directement aux propriétaires.",
  alternates: { canonical: "/reservation" },
};

type Params = Record<string, string | string[] | undefined>;
const single = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");
const bounded = (value: string, min: number, max: number, fallback: number) => {
  const n = Number(value);
  return value !== "" && Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export default async function ReservationPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, calendar, settings] = await Promise.all([searchParams, getPublicCalendar(), getSettings()]);
  const taken = new Set(calendar.unavailable);
  const [from, to] = [single(params.arrivee), single(params.depart)];
  const arrival = isIsoDate(from) && canArrive(calendar, taken, from) ? from : null;
  const departure = arrival && isIsoDate(to) && canDepart(calendar, taken, arrival, to) ? to : null;
  const adults = bounded(single(params.adultes), 1, settings.maxGuests, 2);
  const children = bounded(single(params.enfants), 0, settings.maxGuests - adults, 0);
  const rejected = (from || to) && !departure;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="section-title">Réserver votre séjour</h1>
      <p className="mt-3 mb-8 max-w-2xl text-lg text-muted">Directement auprès des propriétaires, sans commission de plateforme.</p>
      {rejected && <p role="status" className="mb-6 rounded-xl bg-amber-soft p-4 text-amber-ink">Les dates demandées ne sont pas disponibles. Choisissez une autre période dans le calendrier.</p>}
      <BookingFlow
        calendar={calendar}
        maxGuests={settings.maxGuests}
        cleaning={{ feeCents: settings.cleaningFeeCents, mandatory: settings.cleaningMandatory }}
        holdHours={settings.holdHours}
        initial={{ dates: { arrival, departure }, guests: { adults, children } }}
      />
    </div>
  );
}
