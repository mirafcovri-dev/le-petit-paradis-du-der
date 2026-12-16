"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { DayPicker } from "react-day-picker";
import { fr } from "react-day-picker/locale";
import { canArrive, canDepart, minNightsFor, type PublicCalendar } from "@/lib/availability/selection";
import { formatDate, fromLocalDate, nightsBetween, toLocalDate, type IsoDate } from "@/lib/dates";

export interface StayDates {
  arrival: IsoDate | null;
  departure: IsoDate | null;
}

interface Props {
  calendar: PublicCalendar;
  value: StayDates;
  onChange: (value: StayDates) => void;
  /** Deux mois côte à côte sur grand écran. */
  twoMonths?: boolean;
}

/** Choix de l'arrivée puis du départ. La nuit du départ n'est pas occupée. */
export function StayCalendar({ calendar, value, onChange, twoMonths = true }: Props) {
  const taken = useMemo(() => new Set(calendar.unavailable), [calendar]);
  const { arrival, departure } = value;
  const choosingDeparture = arrival !== null && departure === null;

  const selectable = (day: IsoDate) =>
    choosingDeparture && day > arrival ? canDepart(calendar, taken, arrival, day) : canArrive(calendar, taken, day);

  const pick = (date: Date) => {
    const day = fromLocalDate(date);
    onChange(choosingDeparture && day > arrival ? { arrival, departure: day } : { arrival: day, departure: null });
  };

  const min = arrival ? minNightsFor(calendar, arrival) : calendar.minNights;
  const message = !arrival
    ? "Choisissez votre date d'arrivée."
    : !departure
      ? `Arrivée le ${formatDate(arrival)}. Choisissez le départ (${min} nuit${min > 1 ? "s" : ""} minimum).`
      : `Du ${formatDate(arrival)} au ${formatDate(departure)}, ${nightsBetween(arrival, departure)} nuits.`;

  return (
    <div>
      <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p aria-live="polite" className="font-medium">{message}</p>
        {arrival && (
          <button type="button" onClick={() => onChange({ arrival: null, departure: null })} className="link min-h-11 font-medium">
            Effacer les dates
          </button>
        )}
      </div>
      <DayPicker
        locale={fr}
        numberOfMonths={twoMonths ? 2 : 1}
        defaultMonth={toLocalDate(arrival ?? calendar.firstDay)}
        startMonth={toLocalDate(calendar.firstDay)}
        endMonth={toLocalDate(calendar.lastDay)}
        today={toLocalDate(calendar.firstDay)}
        onDayClick={(date, modifiers) => !modifiers.disabled && pick(date)}
        disabled={(date) => !selectable(fromLocalDate(date))}
        modifiers={{
          taken: (date) => taken.has(fromLocalDate(date)),
          start: arrival ? [toLocalDate(arrival)] : [],
          end: departure ? [toLocalDate(departure)] : [],
          alone: arrival && !departure ? [toLocalDate(arrival)] : [],
          middle: (date) => arrival !== null && departure !== null && fromLocalDate(date) > arrival && fromLocalDate(date) < departure,
        }}
        modifiersClassNames={{ taken: "cal-taken", start: "cal-start", end: "cal-end", alone: "cal-alone", middle: "cal-middle" }}
        labels={{
          labelDayButton: (date, m) => {
            const day = formatDate(fromLocalDate(date));
            if (m.start) return `${day}, arrivée`;
            if (m.end) return `${day}, départ`;
            return m.taken ? `${day}, indisponible` : m.disabled ? `${day}, non sélectionnable` : day;
          },
          labelNext: () => "Mois suivant",
          labelPrevious: () => "Mois précédent",
        }}
        classNames={{
          root: "cal",
          months: `cal-months ${twoMonths ? "lg:grid-cols-2 max-lg:[&>*:nth-child(n+3)]:hidden" : ""}`,
          month_caption: "cal-caption",
          nav: "cal-nav",
          month_grid: "cal-grid",
          weekday: "cal-weekday",
          day: "cal-day",
          disabled: "cal-disabled",
          hidden: "invisible",
        }}
        components={{ Chevron: ({ orientation }) => (orientation === "left" ? <ChevronLeft aria-hidden /> : <ChevronRight aria-hidden />) }}
      />
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <li className="flex items-center gap-2"><span aria-hidden className="size-4 rounded border border-sand-deep bg-white" />Disponible</li>
        <li className="flex items-center gap-2"><span aria-hidden className="size-4 rounded border border-sand-deep bg-[repeating-linear-gradient(135deg,transparent_0_3px,color-mix(in_srgb,var(--color-wood)_50%,transparent)_3px_5px)]" />Indisponible</li>
        <li className="flex items-center gap-2"><span aria-hidden className="size-4 rounded bg-forest" />Votre séjour</li>
      </ul>
    </div>
  );
}
