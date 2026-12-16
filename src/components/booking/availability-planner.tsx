"use client";

import Link from "next/link";
import { useState } from "react";
import type { PublicCalendar } from "@/lib/availability/selection";
import { GuestPicker, type Guests } from "./guest-stepper";
import { PriceSummary } from "./price-summary";
import { stayQuery } from "./quick-search";
import { StayCalendar, type StayDates } from "./stay-calendar";
import { useQuote } from "./use-quote";

/** Calendrier de la page d'accueil : dates, voyageurs, prix, puis passage à la réservation. */
export function AvailabilityPlanner({ calendar, maxGuests }: { calendar: PublicCalendar; maxGuests: number }) {
  const [dates, setDates] = useState<StayDates>({ arrival: null, departure: null });
  const [guests, setGuests] = useState<Guests>({ adults: 2, children: 0 });
  const { quote, error, loading } = useQuote(dates, guests, false);

  return (
    <div className="card grid lg:grid-cols-[1fr_21rem]">
      <div className="p-4 sm:p-7">
        <StayCalendar calendar={calendar} value={dates} onChange={setDates} />
      </div>
      <div className="flex flex-col gap-5 border-t border-sand-deep p-5 sm:p-7 lg:border-t-0 lg:border-l">
        <GuestPicker value={guests} onChange={setGuests} maxGuests={maxGuests} />
        <div aria-live="polite" className="border-t border-sand-deep pt-5 lg:min-h-64">
          {quote ? (
            <PriceSummary quote={quote} demo={quote.demoPricing} />
          ) : (
            <p className={error ? "text-danger" : "text-muted"}>
              {error ?? (loading ? "Calcul du prix…" : "Choisissez une date d'arrivée et une date de départ : le prix s'affiche ici, avec le détail.")}
            </p>
          )}
        </div>
        <Link href={stayQuery(dates, guests)} className="btn btn-primary mt-auto w-full">
          {quote ? "Continuer avec ces dates" : "Faire une demande"}
        </Link>
      </div>
    </div>
  );
}
