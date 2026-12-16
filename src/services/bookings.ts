import { randomInt } from "node:crypto";
import type { BookingOrigin, BookingStatus, Prisma } from "@/generated/prisma/client";
import { addMonths, formatDate, listNights, today, type IsoDate } from "@/lib/dates";
import { AppError, isUniqueViolation } from "@/lib/errors";
import { computeQuote, type Quote, type QuoteInput, type QuoteOptions } from "@/lib/pricing/quote";
import { prisma, type Tx } from "@/lib/prisma";
import type { BookingRequest, ManualBooking } from "@/lib/validation/booking";
import { logAudit } from "./audit";
import { findOccupancy } from "./availability";
import { notifyBookingRequest, notifyStatusChange } from "./notifications";
import { getPricingConfig, getSettings } from "./settings";

export const bookingInclude = { guest: true, price: true } satisfies Prisma.BookingInclude;
export type BookingWithDetails = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

const TAKEN = "Ces dates viennent d'être prises. Choisissez une autre période dans le calendrier.";

// Sans 0/O ni 1/I : la référence se dicte facilement au téléphone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newReference = () => `PPD-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Transitions autorisées : toute autre demande est refusée. */
const TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING: ["CONFIRMED", "REFUSED", "CANCELLED", "EXPIRED"],
  CONFIRMED: ["CANCELLED"],
  CANCELLED: [],
  REFUSED: [],
  EXPIRED: [],
};

/** Libère les demandes dont le verrou temporaire est dépassé. */
export async function expireStaleBookings(now = new Date()): Promise<number> {
  const stale = await prisma.booking.findMany({ where: { status: "PENDING", holdExpiresAt: { lte: now } }, select: { id: true } });
  let expired = 0;
  for (const { id } of stale) {
    const done = await prisma.$transaction(async (tx) => {
      // Re-vérifié dans la transaction : la demande a pu être confirmée entre-temps.
      const { count } = await tx.booking.updateMany({
        where: { id, status: "PENDING", holdExpiresAt: { lte: now } },
        data: { status: "EXPIRED", closedAt: now },
      });
      if (count === 0) return false;
      await tx.occupiedNight.deleteMany({ where: { bookingId: id } });
      await logAudit({ action: "booking.expired", entity: "Booking", entityId: id }, tx);
      return true;
    });
    if (!done) continue;
    expired += 1;
    await notifyStatusChange(await getBooking(id));
  }
  return expired;
}

export async function getBooking(id: string): Promise<BookingWithDetails> {
  const booking = await prisma.booking.findUnique({ where: { id }, include: bookingInclude });
  if (!booking) throw new AppError("NOT_FOUND", "Cette réservation n'existe pas.");
  return booking;
}

async function assertFree(tx: Tx, arrival: IsoDate, departure: IsoDate) {
  const { nights, external } = await findOccupancy(arrival, departure, tx);
  if (external.length > 0 || nights.length > 0) throw new AppError("UNAVAILABLE", TAKEN);
}

/** Devis pour le site public : dates, capacité, disponibilité et prix vérifiés côté serveur. */
export async function quoteStay(input: QuoteInput): Promise<Quote & { demoPricing: boolean }> {
  await assertBookableWindow(input);
  const config = await getPricingConfig();
  const quote = computeQuote(input, config);
  await assertFree(prisma, input.arrival, input.departure);
  return { ...quote, demoPricing: config.demoPricing };
}

async function assertBookableWindow({ arrival, departure }: { arrival: IsoDate; departure: IsoDate }) {
  const { bookingHorizonMonths } = await getSettings();
  if (arrival < today()) throw new AppError("VALIDATION", "La date d'arrivée est déjà passée.");
  if (departure > addMonths(today(), bookingHorizonMonths)) {
    throw new AppError("VALIDATION", "Cette période n'est pas encore ouverte à la réservation.");
  }
}

interface NewBooking {
  stay: QuoteInput;
  guest: { firstName: string; lastName: string; email: string; phone: string };
  origin: BookingOrigin;
  status: "PENDING" | "CONFIRMED";
  guestMessage?: string;
  internalNotes?: string;
  idempotencyKey?: string;
  expectedTotalCents?: number;
  quoteOptions?: QuoteOptions;
  userId?: string;
}

async function insertBooking(input: NewBooking): Promise<BookingWithDetails> {
  const { stay, status } = input;
  try {
    return await prisma.$transaction(async (tx) => {
      const [settings, config] = await Promise.all([getSettings(tx), getPricingConfig(tx)]);
      const quote = computeQuote(stay, config, input.quoteOptions);
      if (input.expectedTotalCents !== undefined && input.expectedTotalCents !== quote.totalCents) {
        throw new AppError("PRICE_CHANGED", "Le tarif vient d'être mis à jour. Vérifiez le nouveau montant avant de valider.");
      }
      await assertFree(tx, stay.arrival, stay.departure);

      const now = new Date();
      const { nights, breakdown, ...amounts } = quote;
      const booking = await tx.booking.create({
        data: {
          reference: newReference(),
          idempotencyKey: input.idempotencyKey,
          status,
          origin: input.origin,
          arrival: stay.arrival,
          departure: stay.departure,
          adults: stay.adults,
          children: stay.children,
          guestMessage: input.guestMessage,
          internalNotes: input.internalNotes,
          consentAt: input.origin === "WEBSITE" ? now : null,
          holdExpiresAt: status === "PENDING" ? new Date(now.getTime() + settings.holdHours * 3_600_000) : null,
          confirmedAt: status === "CONFIRMED" ? now : null,
          guest: { create: input.guest },
          price: { create: { ...amounts, nights, breakdown: breakdown.map((l) => ({ ...l })), isDemoPricing: config.demoPricing } },
        },
        include: bookingInclude,
      });
      // Verrou : la clé unique sur la nuit fait échouer la seconde de deux demandes simultanées.
      await tx.occupiedNight.createMany({ data: listNights(stay.arrival, stay.departure).map((night) => ({ night, bookingId: booking.id })) });
      if (status === "CONFIRMED") await createLogistics(tx, booking.id);
      await logAudit(
        {
          action: input.origin === "WEBSITE" ? "booking.requested" : "booking.created",
          entity: "Booking",
          entityId: booking.id,
          userId: input.userId,
          details: { reference: booking.reference, arrival: stay.arrival, departure: stay.departure, totalCents: quote.totalCents },
        },
        tx,
      );
      return booking;
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("UNAVAILABLE", TAKEN);
    throw error;
  }
}

/** Demande envoyée depuis le site. Un second envoi du même formulaire renvoie la même demande. */
export async function createBookingRequest(request: BookingRequest) {
  const findExisting = () => prisma.booking.findUnique({ where: { idempotencyKey: request.idempotencyKey }, include: bookingInclude });
  const existing = await findExisting();
  if (existing) return { booking: existing, emailSent: null };

  await assertBookableWindow(request);
  await expireStaleBookings();
  try {
    const booking = await insertBooking({
      stay: request,
      guest: request.guest,
      origin: "WEBSITE",
      status: "PENDING",
      guestMessage: request.message || undefined,
      idempotencyKey: request.idempotencyKey,
      expectedTotalCents: request.expectedTotalCents,
    });
    return { booking, emailSent: await notifyBookingRequest(booking) };
  } catch (error) {
    // Double clic : la première requête a pu aboutir pendant celle-ci.
    const twin = error instanceof AppError && error.code === "UNAVAILABLE" ? await findExisting() : null;
    if (twin) return { booking: twin, emailSent: null };
    throw error;
  }
}

/** Réservation saisie par les propriétaires (téléphone, habitués…). Confirmée immédiatement. */
export async function createManualBooking(input: ManualBooking, userId: string) {
  await expireStaleBookings();
  return insertBooking({
    stay: input,
    guest: input.guest,
    origin: "MANUAL",
    status: "CONFIRMED",
    internalNotes: input.internalNotes || undefined,
    quoteOptions: { ignoreMinNights: true, accommodationOverrideCents: input.accommodationCents ?? undefined },
    userId,
  });
}

async function createLogistics(tx: Tx, bookingId: string) {
  const [template, settings] = await Promise.all([
    tx.cleaningTask.findMany({ where: { logisticsId: null }, orderBy: { position: "asc" } }),
    getSettings(tx),
  ]);
  await tx.stayLogistics.upsert({
    where: { bookingId },
    update: {},
    create: {
      bookingId,
      arrivalTime: settings.checkInTime,
      departureTime: settings.checkOutTime,
      tasks: { create: template.map(({ label, position }) => ({ label, position })) },
    },
  });
}

export async function changeBookingStatus(id: string, next: "CONFIRMED" | "REFUSED" | "CANCELLED", options: { userId: string; reason?: string }) {
  await expireStaleBookings();
  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id } });
    if (!booking) throw new AppError("NOT_FOUND", "Cette réservation n'existe pas.");
    if (!TRANSITIONS[booking.status].includes(next)) {
      throw new AppError(
        "CONFLICT",
        booking.status === "EXPIRED"
          ? "Cette demande a expiré et ses dates ont été libérées. Créez une réservation manuelle si elles sont encore libres."
          : "Cette réservation a déjà été traitée. Actualisez la page.",
      );
    }
    if (next === "CONFIRMED") {
      const { external } = await findOccupancy(booking.arrival, booking.departure, tx);
      const clash = external[0];
      if (clash) {
        throw new AppError(
          "CONFLICT",
          `Impossible de confirmer : le calendrier externe est occupé du ${formatDate(clash.startDate)} au ${formatDate(clash.endDate)}. Vérifiez sur Airbnb.`,
        );
      }
    }
    const now = new Date();
    const { count } = await tx.booking.updateMany({
      where: { id, status: booking.status },
      data:
        next === "CONFIRMED"
          ? { status: next, confirmedAt: now, holdExpiresAt: null }
          : { status: next, closedAt: now, holdExpiresAt: null, statusReason: options.reason || null },
    });
    if (count === 0) throw new AppError("CONFLICT", "Cette réservation vient d'être modifiée. Actualisez la page.");
    if (next === "CONFIRMED") await createLogistics(tx, id);
    else await tx.occupiedNight.deleteMany({ where: { bookingId: id } });
    await logAudit(
      { action: `booking.${next.toLowerCase()}`, entity: "Booking", entityId: id, userId: options.userId, details: { reference: booking.reference, from: booking.status } },
      tx,
    );
  });
  const booking = await getBooking(id);
  return { booking, emailSent: await notifyStatusChange(booking) };
}

export async function updateInternalNotes(id: string, notes: string, userId: string) {
  await getBooking(id);
  await prisma.booking.update({ where: { id }, data: { internalNotes: notes || null } });
  await logAudit({ action: "booking.notes_updated", entity: "Booking", entityId: id, userId });
}
