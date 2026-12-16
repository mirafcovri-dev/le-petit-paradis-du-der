import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelBooking, confirmBooking, markDepositReceived, refundBookingDeposit, refuseBooking, saveNotes } from "@/app/admin/actions/bookings";
import { ActionForm } from "@/components/admin/action-form";
import { CopyField } from "@/components/admin/copy-field";
import { DemoBadge, Notice, PageTitle, Panel, StatusBadge, TextArea } from "@/components/admin/ui";
import { PriceSummary } from "@/components/booking/price-summary";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateLong, formatDateTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { guestsLabel, PAYMENT } from "@/lib/labels";
import type { QuoteLine } from "@/lib/pricing/quote";
import { prisma } from "@/lib/prisma";
import { bookingInclude, expireStaleBookings } from "@/services/bookings";
import { guestUrl } from "@/services/guest-access";
import { findConflicts } from "@/services/ical-sync";

export const metadata: Metadata = { title: "Réservation" };

const EMAIL_STATUS = { SENT: "Envoyé", NOT_SENT: "Non envoyé (e-mails non configurés)", FAILED: "Échec de l'envoi" };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  await expireStaleBookings();
  const { id } = await params;
  const b = await prisma.booking.findUnique({ where: { id }, include: { ...bookingInclude, emails: { orderBy: { createdAt: "desc" } }, payments: true } });
  if (!b) notFound();
  const conflicts = (await findConflicts()).filter((c) => c.booking.id === id);
  const paidByStripe = b.payments.some((p) => p.status === "DEPOSIT_PAID");
  const lastGuestEmail = b.emails.find((e) => e.recipient === b.guest.email);
  const guestNotTold = b.origin === "WEBSITE" && (b.status === "CONFIRMED" || b.status === "REFUSED" || b.status === "CANCELLED") && lastGuestEmail && lastGuestEmail.status !== "SENT";
  const stay = `du ${formatDate(b.arrival)} au ${formatDate(b.departure)}`;

  return (
    <>
      <Link href="/admin/reservations" className="link mb-3 inline-block py-2">Toutes les réservations</Link>
      <PageTitle title={`${b.guest.firstName} ${b.guest.lastName}`}>
        <div className="flex gap-2"><StatusBadge status={b.status} />{b.isDemo && <DemoBadge />}</div>
      </PageTitle>
      <div className="mb-6 space-y-3 empty:hidden">
        {conflicts.map(({ event }) => <Notice key={event.id} tone="danger"><strong>Double réservation</strong> avec {event.source.name}, du {formatDate(event.startDate)} au {formatDate(event.endDate)}. Contactez rapidement l&apos;un des voyageurs.</Notice>)}
        {b.status === "PENDING" && b.holdExpiresAt && <Notice tone="warning">Répondez avant le <strong>{formatDateTime(b.holdExpiresAt)}</strong>. Ensuite, la demande expire et les dates se libèrent.</Notice>}
        {guestNotTold && <Notice tone="warning">Aucun e-mail n&apos;est parti : prévenez {b.guest.firstName} vous-même. Le texte prêt à copier se trouve dans « E-mails ».</Notice>}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {b.status === "PENDING" && (
            <Panel title="Votre réponse">
              <ActionForm action={confirmBooking} hidden={{ id }} submit="Accepter la demande" confirm={`Confirmer le séjour de ${b.guest.firstName} ${stay} ?`} />
              <details className="mt-5 border-t border-sand-deep pt-4">
                <summary className="min-h-11 py-2 font-semibold">Refuser la demande</summary>
                <ActionForm action={refuseBooking} hidden={{ id }} submit="Refuser" variant="danger" confirm="Refuser cette demande ? Les dates seront libérées." className="mt-3">
                  <TextArea label="Message au voyageur (facultatif)" name="reason" maxLength={500} />
                </ActionForm>
              </details>
            </Panel>
          )}
          <Panel title="Le séjour">
            <dl className="grid gap-4 sm:grid-cols-2">
              {[["Arrivée", formatDateLong(b.arrival)], ["Départ", formatDateLong(b.departure)], ["Voyageurs", guestsLabel(b)], ["Référence", b.reference], ["Origine", b.origin === "WEBSITE" ? "Site internet" : "Ajoutée à la main"], ["Reçue le", formatDateTime(b.createdAt)]].map(([label, value]) => (
                <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-semibold first-letter:uppercase">{value}</dd></div>
              ))}
            </dl>
            {b.guestMessage && <div className="mt-5 rounded-xl bg-sand p-4"><p className="text-sm text-muted">Message du voyageur</p><p className="mt-1 break-words whitespace-pre-wrap">{b.guestMessage}</p></div>}
            {b.statusReason && <p className="mt-5 rounded-xl bg-sand p-4">Motif : {b.statusReason}</p>}
          </Panel>
          <Panel title="Coordonnées">
            <div className="flex flex-wrap gap-3">
              {b.guest.phone && <a href={`tel:${b.guest.phone.replace(/[^\d+]/g, "")}`} className="btn btn-outline">Appeler le {b.guest.phone}</a>}
              {b.guest.email && <a href={`mailto:${encodeURIComponent(b.guest.email)}`} className="btn btn-outline max-w-full"><span className="truncate">Écrire à {b.guest.email}</span></a>}
              {!b.guest.phone && !b.guest.email && <p className="text-muted">Aucune coordonnée enregistrée.</p>}
            </div>
          </Panel>
          <Panel title="Notes internes" intro="Visibles uniquement par vous.">
            <ActionForm action={saveNotes} hidden={{ id }} submit="Enregistrer les notes" variant="outline">
              <TextArea label="Notes" name="notes" defaultValue={b.internalNotes ?? ""} maxLength={2000} rows={4} />
            </ActionForm>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Récapitulatif financier">
            {b.price && <PriceSummary quote={{ ...b.price, breakdown: b.price.breakdown as unknown as QuoteLine[] }} demo={b.price.isDemoPricing} />}
            {b.status === "CONFIRMED" && (
              <div className="mt-5 border-t border-sand-deep pt-4">
                <p className="mb-3 font-semibold">{PAYMENT[b.paymentStatus]}</p>
                {!paidByStripe && b.paymentStatus !== "REFUNDED" && <ActionForm action={markDepositReceived} hidden={{ id, received: String(b.paymentStatus !== "DEPOSIT_PAID") }} submit={b.paymentStatus === "DEPOSIT_PAID" ? "Noter comme non réglé" : "Noter l'acompte comme reçu"} variant="outline" small />}
              </div>
            )}
            {paidByStripe && env.stripe && <div className="mt-4"><ActionForm action={refundBookingDeposit} hidden={{ id }} submit="Rembourser l'acompte" variant="danger" small confirm="Rembourser la totalité de l'acompte par Stripe ? Cette opération est définitive." /></div>}
          </Panel>
          {b.status !== "EXPIRED" && b.status !== "REFUSED" && b.status !== "CANCELLED" && (
            <Panel title="Lien du voyageur" intro="Page personnelle où le voyageur suit son séjour et retrouve la fiche d'accueil.">
              <CopyField value={guestUrl(b)} label="Lien de l'espace séjour" />
              {b.status === "CONFIRMED" && <Link href={`/admin/reservations/${id}/fiche`} className="btn btn-outline mt-4">Voir la fiche d&apos;accueil</Link>}
            </Panel>
          )}
          <Panel title="E-mails">
            {b.emails.length === 0 && <p className="text-muted">Aucun e-mail pour cette réservation.</p>}
            <ul className="divide-y divide-sand-deep">
              {b.emails.map((e) => (
                <li key={e.id} className="py-2">
                  <details>
                    <summary className="py-1.5"><span className="font-medium">{e.subject}</span><span className={`block text-sm ${e.status === "SENT" ? "text-muted" : "text-danger"}`}>{EMAIL_STATUS[e.status]}, {formatDateTime(e.createdAt)}</span></summary>
                    <p className="mt-2 rounded-xl bg-sand p-4 text-sm break-words whitespace-pre-wrap">{e.body}</p>
                  </details>
                </li>
              ))}
            </ul>
          </Panel>
          {b.status === "CONFIRMED" && (
            <details className="card p-5">
              <summary className="min-h-11 py-2 font-semibold text-danger">Annuler cette réservation</summary>
              <ActionForm action={cancelBooking} hidden={{ id }} submit="Annuler la réservation" variant="danger" confirm={`Annuler le séjour de ${b.guest.firstName} ${stay} ? C'est définitif.${paidByStripe ? " L'acompte n'est pas remboursé automatiquement." : ""}`} className="mt-3">
                <TextArea label="Message au voyageur (facultatif)" name="reason" maxLength={500} />
              </ActionForm>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
