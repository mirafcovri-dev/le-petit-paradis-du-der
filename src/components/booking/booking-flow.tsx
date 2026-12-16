"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { PublicCalendar } from "@/lib/availability/selection";
import { formatDateLong } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import { GuestPicker, type Guests } from "./guest-stepper";
import { PriceSummary } from "./price-summary";
import { StayCalendar, type StayDates } from "./stay-calendar";
import { useQuote } from "./use-quote";

interface Props {
  calendar: PublicCalendar;
  maxGuests: number;
  cleaning: { feeCents: number; mandatory: boolean };
  initial: { dates: StayDates; guests: Guests };
  holdHours: number;
}

const STEPS = ["Séjour et voyageurs", "Vos coordonnées", "Récapitulatif"] as const;
const EMPTY = { firstName: "", lastName: "", email: "", phone: "", message: "", website: "" };
type Contact = typeof EMPTY;

export function BookingFlow({ calendar: initialCalendar, maxGuests, cleaning, initial, holdHours }: Props) {
  const router = useRouter();
  const [calendar, setCalendar] = useState(initialCalendar);
  const [step, setStep] = useState(0);
  const [dates, setDates] = useState(initial.dates);
  const [guests, setGuests] = useState(initial.guests);
  const [withCleaning, setWithCleaning] = useState(cleaning.mandatory);
  const [contact, setContact] = useState<Contact>(EMPTY);
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const { quote, error, loading, refresh } = useQuote(dates, guests, withCleaning);

  // À chaque étape, le titre reçoit le focus : repère visuel et annonce pour les lecteurs d'écran.
  useEffect(() => {
    if (firstRender.current) firstRender.current = false;
    else heading.current?.focus();
  }, [step]);

  // Tout changement de séjour produit une nouvelle demande, jamais un doublon de l'ancienne.
  const change = <T,>(set: (value: T) => void) => (value: T) => {
    idempotencyKey.current = null;
    setSubmitError(null);
    set(value);
  };
  const field = (name: keyof Contact) => ({
    id: `booking-${name}`,
    value: contact[name],
    onChange: (e: { target: { value: string } }) => change(setContact)({ ...contact, [name]: e.target.value }),
  });

  async function submit() {
    if (!quote || sending) return;
    setSending(true);
    setSubmitError(null);
    idempotencyKey.current ??= crypto.randomUUID();
    const { message, website, ...guest } = contact;
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...dates, ...guests, withCleaning, guest, message, website, acceptTerms: accepted, expectedTotalCents: quote.totalCents, idempotencyKey: idempotencyKey.current }),
      });
      const data = await response.json();
      if (response.ok) return router.push(data.url);
      setSubmitError(data.message);
      if (data.code === "PRICE_CHANGED") refresh();
      if (data.code === "UNAVAILABLE") {
        // Les dates viennent d'être prises : on recharge le vrai calendrier.
        const fresh = await fetch("/api/availability");
        if (fresh.ok) setCalendar(await fresh.json());
        setDates({ arrival: null, departure: null });
        setStep(0);
      }
    } catch {
      setSubmitError("Connexion interrompue. Votre demande n'a peut-être pas été envoyée : vous pouvez réessayer sans risque de doublon.");
    }
    setSending(false);
  }

  const next = (e: FormEvent) => {
    e.preventDefault();
    if (step === 2) void submit();
    else if (step === 1 || quote) setStep(step + 1);
  };

  const footer = (label: string, disabled = false): ReactNode => (
    <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
      {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} disabled={sending} className="btn btn-outline">Retour</button> : <span />}
      <button type="submit" disabled={disabled || sending} className="btn btn-primary">{label}</button>
    </div>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem] lg:gap-8">
      <form onSubmit={next} className="card p-4 shadow-soft sm:p-8">
        <ol className="mb-7 grid grid-cols-3 gap-2" aria-label="Étapes de la réservation">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined} className={`border-t-4 pt-2 text-sm leading-tight ${i <= step ? "border-forest font-semibold text-forest-deep" : "border-sand-deep text-muted"}`}>
              {i + 1}. {label}
            </li>
          ))}
        </ol>
        <h2 ref={heading} tabIndex={-1} className="mb-5 font-serif text-2xl text-forest-deep outline-none">{STEPS[step]}</h2>
        {submitError && <p role="alert" className="mb-5 rounded-xl bg-danger-soft p-4 text-danger">{submitError}</p>}

        {step === 0 && (
          <>
            <StayCalendar calendar={calendar} value={dates} onChange={change(setDates)} />
            <div className="mt-7 border-t border-sand-deep pt-6">
              <GuestPicker value={guests} onChange={change(setGuests)} maxGuests={maxGuests} className="grid gap-x-12 gap-y-4 sm:grid-cols-2" />
              <p className="mt-3 text-sm text-muted">{maxGuests} voyageurs au maximum, enfants compris.</p>
            </div>
            {cleaning.feeCents > 0 && (
              <label className="mt-5 flex items-start gap-3 rounded-xl border border-sand-deep p-4">
                <input type="checkbox" checked={withCleaning} disabled={cleaning.mandatory} onChange={(e) => change(setWithCleaning)(e.target.checked)} className="mt-0.5 size-5 accent-forest" />
                <span>
                  <span className="font-semibold">Ménage de fin de séjour, {formatCents(cleaning.feeCents)}</span>
                  <span className="block text-muted">{cleaning.mandatory ? "Inclus dans chaque séjour." : "Facultatif. Sans cette option, le logement est à rendre propre."}</span>
                </span>
              </label>
            )}
            {error && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-danger">{error}</p>}
            {quote && (
              <p className="mt-6 flex justify-between text-lg font-semibold text-forest-deep lg:hidden">
                <span>Total, {quote.nights} nuits</span>
                <span className="tabular-nums">{formatCents(quote.totalCents)}</span>
              </p>
            )}
            {footer(loading ? "Calcul du prix…" : "Continuer", !quote)}
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <div><label htmlFor="booking-firstName" className="label">Prénom</label><input {...field("firstName")} required maxLength={80} autoComplete="given-name" className="field" /></div>
              <div><label htmlFor="booking-lastName" className="label">Nom</label><input {...field("lastName")} required maxLength={80} autoComplete="family-name" className="field" /></div>
              <div><label htmlFor="booking-email" className="label">E-mail</label><input {...field("email")} type="email" required maxLength={254} autoComplete="email" className="field" /></div>
              <div><label htmlFor="booking-phone" className="label">Téléphone</label><input {...field("phone")} type="tel" required minLength={8} maxLength={30} pattern="\+?[0-9 .\(\)\-]+" title="Chiffres, espaces et signe + uniquement" autoComplete="tel" className="field" /></div>
            </div>
            <div className="mt-5">
              <label htmlFor="booking-message" className="label">Une demande particulière ? <span className="font-normal text-muted">(facultatif)</span></label>
              <textarea {...field("message")} maxLength={1000} rows={4} className="field" />
            </div>
            <div aria-hidden className="absolute -left-[9999px]"><label>Ne pas remplir<input {...field("website")} tabIndex={-1} autoComplete="off" /></label></div>
            <p className="mt-4 text-sm text-muted">Ces informations servent uniquement à traiter votre demande. <Link href="/confidentialite" target="_blank" className="link">En savoir plus</Link></p>
            {footer("Voir le récapitulatif")}
          </>
        )}

        {step === 2 && dates.arrival && dates.departure && (
          <>
            <dl className="grid gap-5 sm:grid-cols-2">
              {[
                ["Arrivée", formatDateLong(dates.arrival)],
                ["Départ", formatDateLong(dates.departure)],
                ["Voyageurs", `${guests.adults} adulte${guests.adults > 1 ? "s" : ""}${guests.children ? `, ${guests.children} enfant${guests.children > 1 ? "s" : ""}` : ""}`],
                ["À votre nom", `${contact.firstName} ${contact.lastName}`],
                ["E-mail", contact.email],
                ["Téléphone", contact.phone],
              ].map(([label, value]) => (
                <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className={`font-semibold break-words ${label === "Arrivée" || label === "Départ" ? "first-letter:uppercase" : ""}`}>{value}</dd></div>
              ))}
            </dl>
            {contact.message && <p className="mt-5 rounded-xl bg-sand p-4 break-words whitespace-pre-wrap">{contact.message}</p>}
            <div className="mt-6 border-t border-sand-deep pt-6 lg:hidden">{quote && <PriceSummary quote={quote} demo={quote.demoPricing} />}</div>
            <p className="mt-6 rounded-xl bg-lake-soft p-4">
              Vous envoyez une <strong>demande</strong>, pas encore une réservation ferme. Les dates vous sont gardées {holdHours} heures, le temps que les propriétaires vous répondent. Aucun paiement n&apos;est demandé maintenant.
            </p>
            <label className="mt-5 flex items-start gap-3">
              <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-forest" />
              <span>J&apos;accepte les <Link href="/conditions" target="_blank" className="link">conditions de location</Link> et j&apos;ai lu la <Link href="/confidentialite" target="_blank" className="link">politique de confidentialité</Link>.</span>
            </label>
            {footer(sending ? "Envoi de la demande…" : "Envoyer ma demande", !quote)}
          </>
        )}
      </form>

      <aside aria-label="Prix du séjour" aria-live="polite" className={`card p-5 sm:p-7 lg:sticky lg:top-28 ${step === 2 ? "max-lg:hidden" : ""}`}>
        <h2 className="mb-4 font-serif text-xl text-forest-deep">Prix du séjour</h2>
        {quote ? <PriceSummary quote={quote} demo={quote.demoPricing} /> : <p className="text-muted">{loading ? "Calcul du prix…" : "Le détail apparaît ici dès que vos dates sont choisies."}</p>}
      </aside>
    </div>
  );
}

