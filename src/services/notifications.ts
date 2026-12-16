import type { Booking, ExternalEvent, Guest, IcalSource } from "@/generated/prisma/client";
import { formatDate, formatDateTime } from "@/lib/dates";
import { sendEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { formatCents } from "@/lib/money";
import type { BookingWithDetails } from "./bookings";
import { guestUrl } from "./guest-access";
import { getSettings } from "./settings";

const signoff = "À bientôt au bord du lac,\nLe petit Paradis du Der";
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

function summary(b: BookingWithDetails): string {
  const p = b.price;
  return [
    `Référence : ${b.reference}`,
    `Arrivée : ${formatDate(b.arrival)}`,
    `Départ : ${formatDate(b.departure)}`,
    `Voyageurs : ${plural(b.adults, "adulte")}${b.children ? `, ${plural(b.children, "enfant")}` : ""}`,
    ...(p
      ? [
          `Hébergement (${plural(p.nights, "nuit")}) : ${formatCents(p.accommodationCents)}`,
          ...(p.cleaningCents ? [`Ménage : ${formatCents(p.cleaningCents)}`] : []),
          ...(p.touristTaxCents ? [`Taxe de séjour : ${formatCents(p.touristTaxCents)}`] : []),
          `Total : ${formatCents(p.totalCents)}`,
          `Acompte (${p.depositPercent} %) : ${formatCents(p.depositCents)}`,
          `Solde : ${formatCents(p.balanceCents)}`,
          ...(p.isDemoPricing ? ["Attention : tarifs de démonstration, non contractuels."] : []),
        ]
      : []),
  ].join("\n");
}

async function contactLines(): Promise<string> {
  const { contactEmail, contactPhone } = await getSettings();
  const lines = [contactPhone && `Téléphone : ${contactPhone}`, contactEmail && `E-mail : ${contactEmail}`].filter(Boolean);
  return lines.length ? `Une question ?\n${lines.join("\n")}` : `Une question ? Écrivez-nous depuis ${env.appUrl}/#contact`;
}

/** Renvoie vrai seulement si l'e-mail du voyageur est réellement parti. */
export async function notifyBookingRequest(b: BookingWithDetails): Promise<boolean> {
  const { ownerEmail, contactEmail } = await getSettings();
  const deadline = b.holdExpiresAt ? `Les dates vous sont réservées jusqu'au ${formatDateTime(b.holdExpiresAt)}, le temps que nous vous répondions.` : "";
  const guest = await sendEmail({
    to: b.guest.email,
    bookingId: b.id,
    replyTo: contactEmail ?? undefined,
    subject: `Votre demande de séjour ${b.reference} est bien reçue`,
    text: `Bonjour ${b.guest.firstName},\n\nMerci pour votre demande. Elle n'est pas encore confirmée : nous la vérifions et revenons vers vous rapidement. ${deadline}\n\n${summary(b)}\n\nSuivre votre demande :\n${guestUrl(b)}\n\n${await contactLines()}\n\n${signoff}`,
  });
  if (ownerEmail) {
    await sendEmail({
      to: ownerEmail,
      bookingId: b.id,
      replyTo: b.guest.email,
      subject: `Nouvelle demande : ${formatDate(b.arrival)} → ${formatDate(b.departure)}`,
      text: `Nouvelle demande de réservation à traiter.\n\n${b.guest.firstName} ${b.guest.lastName}\n${b.guest.phone}\n${b.guest.email}\n\n${summary(b)}${b.guestMessage ? `\n\nMessage du voyageur :\n${b.guestMessage}` : ""}\n\nRépondre à la demande :\n${env.appUrl}/admin/reservations/${b.id}`,
    });
  }
  return guest === "SENT";
}

export async function notifyStatusChange(b: BookingWithDetails): Promise<boolean> {
  if (!b.guest.email) return false;
  const reason = b.statusReason ? `\n\n${b.statusReason}` : "";
  const deposit = b.price && b.price.depositCents > 0 && env.stripe ? `\n\nVous pouvez régler l'acompte de ${formatCents(b.price.depositCents)} depuis votre espace séjour.` : "";
  const messages: Partial<Record<Booking["status"], { subject: string; intro: string }>> = {
    CONFIRMED: { subject: "Votre séjour est confirmé", intro: `Bonne nouvelle : votre séjour est confirmé !${deposit}\n\nVotre espace séjour, avec les informations d'arrivée à l'approche de la date :\n${guestUrl(b)}` },
    REFUSED: { subject: "Votre demande de séjour", intro: `Nous ne pouvons malheureusement pas donner suite à votre demande pour ces dates.${reason}\n\nD'autres périodes sont peut-être disponibles :\n${env.appUrl}/reservation` },
    CANCELLED: { subject: "Votre séjour est annulé", intro: `Votre réservation est annulée.${reason}` },
    EXPIRED: { subject: "Votre demande de séjour a expiré", intro: `Nous n'avons pas pu confirmer votre demande à temps et les dates ont été libérées. Vous pouvez refaire une demande :\n${env.appUrl}/reservation` },
  };
  const message = messages[b.status];
  if (!message) return false;
  const { contactEmail } = await getSettings();
  return (
    (await sendEmail({
      to: b.guest.email,
      bookingId: b.id,
      replyTo: contactEmail ?? undefined,
      subject: `${message.subject} (${b.reference})`,
      text: `Bonjour ${b.guest.firstName},\n\n${message.intro}\n\n${summary(b)}\n\n${await contactLines()}\n\n${signoff}`,
    })) === "SENT"
  );
}

type Conflict = { booking: Booking & { guest: Guest }; event: ExternalEvent & { source: IcalSource } };

export async function notifyConflicts(conflicts: Conflict[]): Promise<void> {
  const { ownerEmail } = await getSettings();
  if (!ownerEmail) return;
  const lines = conflicts.map(
    ({ booking, event }) =>
      `- ${booking.reference} (${formatDate(booking.arrival)} → ${formatDate(booking.departure)}) et ${event.source.name} (${formatDate(event.startDate)} → ${formatDate(event.endDate)})`,
  );
  await sendEmail({
    to: ownerEmail,
    subject: "Urgent : double réservation à vérifier",
    text: `Deux réservations se chevauchent. Contactez rapidement l'un des voyageurs.\n\n${lines.join("\n")}\n\n${env.appUrl}/admin/planning`,
  });
}

export async function notifyContactMessage(message: { name: string; email: string; message: string }): Promise<void> {
  const { ownerEmail } = await getSettings();
  if (!ownerEmail) return;
  await sendEmail({
    to: ownerEmail,
    replyTo: message.email,
    subject: "Nouveau message depuis le site",
    text: `${message.name} (${message.email}) vous a écrit :\n\n${message.message}`,
  });
}
