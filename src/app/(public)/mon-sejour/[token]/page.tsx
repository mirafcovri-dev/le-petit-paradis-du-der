import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PayDepositButton } from "@/components/booking/pay-deposit-button";
import { PriceSummary } from "@/components/booking/price-summary";
import { WelcomeSheetView } from "@/components/booking/welcome-sheet";
import { PrintButton } from "@/components/ui/print-button";
import { formatDate, formatDateLong, formatDateTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { formatCents } from "@/lib/money";
import { guestsLabel, STATUS } from "@/lib/labels";
import type { QuoteLine } from "@/lib/pricing/quote";
import { prisma } from "@/lib/prisma";
import { findBookingByToken } from "@/services/guest-access";
import { welcomeAccess } from "@/services/welcome";

export const metadata: Metadata = { title: "Mon séjour", robots: { index: false, follow: false }, referrer: "no-referrer" };

const INTRO = {
  PENDING: "Votre demande est bien enregistrée. Elle n'est pas encore confirmée : les propriétaires doivent l'accepter.",
  CONFIRMED: "Votre séjour est confirmé. Nous avons hâte de vous accueillir !",
  REFUSED: "Les propriétaires n'ont pas pu accepter cette demande.",
  CANCELLED: "Cette réservation est annulée.",
  EXPIRED: "Cette demande a expiré et les dates ont été libérées.",
};

interface Props {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ paiement?: string }>;
}

export default async function StayPage({ params, searchParams }: Props) {
  const [{ token }, { paiement }] = await Promise.all([params, searchParams]);
  const booking = await findBookingByToken(decodeURIComponent(token));
  if (!booking) notFound();

  const [{ sheet, opensOn }, emailed] = await Promise.all([
    welcomeAccess(booking),
    prisma.emailLog.count({ where: { bookingId: booking.id, recipient: booking.guest.email, status: "SENT" } }),
  ]);
  const { price, status } = booking;
  const canPay = env.stripe && status === "CONFIRMED" && booking.paymentStatus !== "DEPOSIT_PAID" && booking.paymentStatus !== "REFUNDED" && price && price.depositCents >= 50;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <span className={`rounded-full px-4 py-1.5 font-semibold ${STATUS[status].className}`}>{STATUS[status].label}</span>
      <h1 className="section-title mt-4">{status === "PENDING" ? `Merci ${booking.guest.firstName}, demande reçue` : `Votre séjour, ${booking.guest.firstName}`}</h1>
      <p className="mt-4 text-lg leading-relaxed">{INTRO[status]}</p>
      {status === "PENDING" && booking.holdExpiresAt && <p className="mt-2 text-lg">Les dates vous sont gardées jusqu&apos;au <strong>{formatDateTime(booking.holdExpiresAt)}</strong>.</p>}
      {booking.statusReason && <p className="mt-4 rounded-xl bg-sand p-4 whitespace-pre-wrap">{booking.statusReason}</p>}
      <p className="mt-4 rounded-xl bg-lake-soft p-4">
        {emailed ? `Un récapitulatif a été envoyé à ${booking.guest.email}.` : "Aucun e-mail n'a pu vous être envoyé. Gardez l'adresse de cette page : elle vous permet de suivre votre demande."}
      </p>

      {paiement === "retour" && booking.paymentStatus !== "DEPOSIT_PAID" && <p role="status" className="mt-4 rounded-xl bg-amber-soft p-4 text-amber-ink">Nous attendons la confirmation du paiement par Stripe. Actualisez la page dans quelques instants.</p>}
      {paiement === "annule" && booking.paymentStatus !== "DEPOSIT_PAID" && <p role="status" className="mt-4 rounded-xl bg-amber-soft p-4 text-amber-ink">Le paiement n&apos;a pas été effectué. Vous pouvez le reprendre quand vous voulez.</p>}

      <section className="card mt-8 p-5 sm:p-8">
        <h2 className="font-serif text-xl text-forest-deep">Séjour {booking.reference}</h2>
        <dl className="mt-4 mb-6 grid gap-4 sm:grid-cols-3">
          {[["Arrivée", formatDateLong(booking.arrival)], ["Départ", formatDateLong(booking.departure)], ["Voyageurs", guestsLabel(booking)]].map(([label, value]) => (
            <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-semibold first-letter:uppercase">{value}</dd></div>
          ))}
        </dl>
        {price && <PriceSummary quote={{ ...price, breakdown: price.breakdown as unknown as QuoteLine[] }} demo={price.isDemoPricing} />}
        {booking.paymentStatus === "DEPOSIT_PAID" && <p className="mt-5 font-semibold text-forest">Acompte reçu, merci !</p>}
        {booking.paymentStatus === "REFUNDED" && <p className="mt-5 font-semibold">Votre acompte a été remboursé.</p>}
        {canPay && <div className="mt-6"><PayDepositButton token={decodeURIComponent(token)} label={`Régler l'acompte de ${formatCents(price.depositCents)}`} /></div>}
      </section>

      {status === "CONFIRMED" && (
        <section className="card mt-6 p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl text-forest-deep">Fiche d&apos;accueil</h2>
            {sheet && <PrintButton label="Imprimer" />}
          </div>
          {sheet ? <WelcomeSheetView sheet={sheet} /> : <p>Adresse exacte, codes d&apos;accès et consignes seront visibles ici à partir du {formatDate(opensOn)}, jusqu&apos;à votre départ.</p>}
        </section>
      )}
    </div>
  );
}
