import type Stripe from "stripe";
import { env } from "@/lib/env";
import { AppError, isUniqueViolation } from "@/lib/errors";
import { prisma, type Tx } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe/client";
import { logAudit } from "./audit";
import { getBooking } from "./bookings";
import { guestUrl } from "./guest-access";

/**
 * L'acompte se règle après l'accord des propriétaires : on n'encaisse jamais une demande
 * qui pourrait être refusée. Seuls les webhooks signés par Stripe changent l'état du paiement.
 */
export async function createDepositCheckout(bookingId: string): Promise<string> {
  const { stripe } = getStripe();
  const booking = await getBooking(bookingId);
  if (booking.status !== "CONFIRMED") throw new AppError("CONFLICT", "L'acompte se règle une fois le séjour confirmé.");
  if (booking.paymentStatus === "DEPOSIT_PAID") throw new AppError("CONFLICT", "L'acompte est déjà réglé.");
  const price = booking.price;
  if (!price || price.depositCents < 50) throw new AppError("CONFLICT", "Aucun acompte n'est à régler en ligne.");
  if (price.isDemoPricing && !env.stripe?.testMode) throw new AppError("CONFLICT", "Cette réservation utilise des tarifs de démonstration : paiement impossible.");

  // Un seul lien de paiement ouvert à la fois, pour éviter un double règlement.
  const open = await prisma.payment.findFirst({ where: { bookingId, status: "PROCESSING", stripeSessionId: { not: null } }, orderBy: { createdAt: "desc" } });
  if (open?.stripeSessionId) {
    const previous = await stripe.checkout.sessions.retrieve(open.stripeSessionId);
    if (previous.status === "open" && previous.url) return previous.url;
    if (previous.status === "complete") throw new AppError("CONFLICT", "Votre paiement est en cours de validation.");
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "fr",
    customer_email: booking.guest.email || undefined,
    client_reference_id: booking.id,
    line_items: [
      { quantity: 1, price_data: { currency: "eur", unit_amount: price.depositCents, product_data: { name: `Acompte séjour ${booking.reference}`, description: `Du ${booking.arrival} au ${booking.departure}` } } },
    ],
    metadata: { bookingId: booking.id },
    payment_intent_data: { metadata: { bookingId: booking.id } },
    success_url: `${guestUrl(booking)}?paiement=retour`,
    cancel_url: `${guestUrl(booking)}?paiement=annule`,
  });
  if (!session.url) throw new AppError("EXTERNAL", "Stripe n'a pas fourni de page de paiement.");
  await prisma.$transaction([
    prisma.payment.create({ data: { bookingId, stripeSessionId: session.id, amountCents: price.depositCents } }),
    prisma.booking.update({ where: { id: bookingId }, data: { paymentStatus: "PROCESSING" } }),
  ]);
  return session.url;
}

const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : value?.id);

async function settleSession(tx: Tx, session: Stripe.Checkout.Session, outcome: "DEPOSIT_PAID" | "FAILED") {
  const payment = await tx.payment.findUnique({ where: { stripeSessionId: session.id } });
  if (!payment || payment.status === "DEPOSIT_PAID" || payment.status === "REFUNDED") return;
  if (outcome === "DEPOSIT_PAID" && (session.amount_total !== payment.amountCents || session.currency !== "eur")) {
    throw new Error(`Montant Stripe inattendu pour le paiement ${payment.id}`);
  }
  await tx.payment.update({ where: { id: payment.id }, data: { status: outcome, stripePaymentId: idOf(session.payment_intent) } });
  await tx.booking.update({ where: { id: payment.bookingId }, data: { paymentStatus: outcome } });
  await logAudit({ action: outcome === "DEPOSIT_PAID" ? "payment.succeeded" : "payment.failed", entity: "Booking", entityId: payment.bookingId, details: { amountCents: payment.amountCents } }, tx);
}

/** Traite un événement Stripe dont la signature a déjà été vérifiée. Rejouer le même est sans effet. */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      await tx.stripeEvent.create({ data: { id: event.id, type: event.type } });
      switch (event.type) {
        case "checkout.session.completed":
          // Certains moyens de paiement sont réglés plus tard (async_payment_succeeded).
          if (event.data.object.payment_status === "paid") await settleSession(tx, event.data.object, "DEPOSIT_PAID");
          break;
        case "checkout.session.async_payment_succeeded":
          await settleSession(tx, event.data.object, "DEPOSIT_PAID");
          break;
        case "checkout.session.async_payment_failed":
        case "checkout.session.expired":
          await settleSession(tx, event.data.object, "FAILED");
          break;
        case "charge.refunded": {
          const charge = event.data.object;
          const payment = await tx.payment.findUnique({ where: { stripePaymentId: idOf(charge.payment_intent) ?? "" } });
          if (!payment) break;
          const status = charge.amount_refunded >= payment.amountCents ? "REFUNDED" : payment.status;
          await tx.payment.update({ where: { id: payment.id }, data: { refundedCents: charge.amount_refunded, status } });
          await tx.booking.update({ where: { id: payment.bookingId }, data: { paymentStatus: status } });
          await logAudit({ action: "payment.refunded", entity: "Booking", entityId: payment.bookingId, details: { refundedCents: charge.amount_refunded } }, tx);
          break;
        }
      }
    });
  } catch (error) {
    if (isUniqueViolation(error)) return;
    throw error;
  }
}

/** Demande le remboursement à Stripe ; l'état change à la réception du webhook. */
export async function refundDeposit(bookingId: string, userId: string): Promise<void> {
  const { stripe } = getStripe();
  const payment = await prisma.payment.findFirst({ where: { bookingId, status: "DEPOSIT_PAID", stripePaymentId: { not: null } } });
  if (!payment?.stripePaymentId) throw new AppError("NOT_FOUND", "Aucun acompte réglé en ligne à rembourser.");
  await stripe.refunds.create({ payment_intent: payment.stripePaymentId }, { idempotencyKey: `remboursement-${payment.id}` });
  await logAudit({ action: "payment.refund_requested", entity: "Booking", entityId: bookingId, userId, details: { amountCents: payment.amountCents } });
}

/** Acompte reçu par virement, chèque ou espèces : noté à la main par les propriétaires. */
export async function setDepositReceived(bookingId: string, received: boolean, userId: string): Promise<void> {
  const booking = await getBooking(bookingId);
  if (booking.status !== "CONFIRMED") throw new AppError("CONFLICT", "L'acompte se note sur une réservation confirmée.");
  if (await prisma.payment.count({ where: { bookingId, status: "DEPOSIT_PAID" } })) throw new AppError("CONFLICT", "Cet acompte a été réglé par Stripe : son état se met à jour tout seul.");
  await prisma.booking.update({ where: { id: bookingId }, data: { paymentStatus: received ? "DEPOSIT_PAID" : "UNPAID" } });
  await logAudit({ action: received ? "payment.marked_received" : "payment.marked_unpaid", entity: "Booking", entityId: bookingId, userId });
}
