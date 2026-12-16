"use client";

import { CalendarDays, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { PublicCalendar } from "@/lib/availability/selection";
import { formatDateShort } from "@/lib/dates";
import { GuestPicker, type Guests } from "./guest-stepper";
import { StayCalendar, type StayDates } from "./stay-calendar";

export function stayQuery(dates: StayDates, guests: Guests) {
  const params = new URLSearchParams({ adultes: String(guests.adults), enfants: String(guests.children) });
  if (dates.arrival) params.set("arrivee", dates.arrival);
  if (dates.departure) params.set("depart", dates.departure);
  return `/reservation?${params}`;
}

/** Barre de réservation du Hero. Les dates proposées viennent du vrai calendrier. */
export function QuickSearch({ calendar, maxGuests }: { calendar: PublicCalendar; maxGuests: number }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [dates, setDates] = useState<StayDates>({ arrival: null, departure: null });
  const [guests, setGuests] = useState<Guests>({ adults: 2, children: 0 });
  const [pending, startTransition] = useTransition();
  const complete = dates.arrival && dates.departure;

  const open = () => dialog.current?.showModal();
  const submit = () => (complete ? startTransition(() => router.push(stayQuery(dates, guests))) : open());

  const dateButton = (label: string, value: string | null) => (
    <button type="button" onClick={open} aria-haspopup="dialog" className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors hover:bg-sand">
      <CalendarDays aria-hidden className="size-5 shrink-0 text-wood" />
      <span className="leading-tight">
        <span className="block text-sm text-muted">{label}</span>
        <span className="font-semibold">{value ? formatDateShort(value) : "Choisir"}</span>
      </span>
    </button>
  );

  return (
    <div className="rounded-card bg-paper p-3 text-ink shadow-soft lg:p-4">
      <div className="grid gap-x-4 gap-y-2 lg:grid-cols-[1.1fr_1.7fr_auto] lg:items-center">
        <div className="grid grid-cols-2 gap-1 lg:border-r lg:border-sand-deep lg:pr-3">
          {dateButton("Arrivée", dates.arrival)}
          {dateButton("Départ", dates.departure)}
        </div>
        <GuestPicker value={guests} onChange={setGuests} maxGuests={maxGuests} className="grid gap-x-8 gap-y-2 px-3 sm:grid-cols-2" />
        <button type="button" onClick={submit} disabled={pending} className="btn btn-primary w-full max-lg:mt-1 lg:w-auto">
          {pending ? "Vérification…" : "Vérifier les disponibilités"}
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-label="Choisir les dates du séjour"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto max-h-dvh w-full max-w-3xl overflow-y-auto rounded-none bg-paper p-5 backdrop:bg-forest-deep/60 max-sm:h-dvh max-sm:max-w-none sm:rounded-card sm:p-7"
      >
        <div className="mb-2 flex items-center justify-between">
          <p className="font-serif text-2xl text-forest-deep">Vos dates</p>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Fermer le calendrier" className="grid size-11 place-items-center rounded-full hover:bg-sand">
            <X aria-hidden />
          </button>
        </div>
        <StayCalendar calendar={calendar} value={dates} onChange={setDates} />
        <button
          type="button"
          disabled={!complete || pending}
          onClick={() => {
            dialog.current?.close();
            submit();
          }}
          className="btn btn-primary mt-6 w-full sm:ml-auto sm:flex sm:w-auto"
        >
          {complete ? "Voir le prix du séjour" : "Choisissez vos dates"}
        </button>
      </dialog>
    </div>
  );
}
