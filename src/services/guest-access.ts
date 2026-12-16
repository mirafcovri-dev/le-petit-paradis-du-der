import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { hmac, safeEqual } from "@/lib/security/crypto";
import { bookingInclude } from "./bookings";

/** Lien personnel du voyageur : référence + signature. Rien n'est stocké, et il ne se devine pas. */
const signature = (bookingId: string) => hmac(env.authSecret, `sejour:${bookingId}`);

export const guestToken = (booking: { id: string; reference: string }) => `${booking.reference}.${signature(booking.id)}`;
export const guestUrl = (booking: { id: string; reference: string }) => `${env.appUrl}/mon-sejour/${guestToken(booking)}`;

export async function findBookingByToken(token: string) {
  const [reference, provided] = token.split(".");
  if (!reference || !provided) return null;
  const booking = await prisma.booking.findUnique({ where: { reference }, include: { ...bookingInclude, logistics: true } });
  return booking && safeEqual(signature(booking.id), provided) ? booking : null;
}
