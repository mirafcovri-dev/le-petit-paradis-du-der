import { addMonths, today } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { logAudit } from "./audit";
import { expireStaleBookings } from "./bookings";
import { syncDueSources } from "./ical-sync";
import { getSettings } from "./settings";

/** RGPD : efface l'identité des voyageurs une fois la durée de conservation écoulée. */
export async function anonymizeOldGuests(): Promise<number> {
  const { retentionMonths } = await getSettings();
  const limit = addMonths(today(), -retentionMonths);
  const guests = await prisma.guest.findMany({
    where: { anonymizedAt: null, bookings: { some: {}, every: { departure: { lt: limit } } } },
    select: { id: true },
  });
  for (const { id } of guests) {
    await prisma.$transaction([
      prisma.guest.update({ where: { id }, data: { firstName: "Voyageur", lastName: "anonymisé", email: "", phone: "", anonymizedAt: new Date() } }),
      prisma.booking.updateMany({ where: { guestId: id }, data: { guestMessage: null, internalNotes: null } }),
      prisma.emailLog.deleteMany({ where: { booking: { guestId: id } } }),
    ]);
  }
  if (guests.length) await logAudit({ action: "guests.anonymized", entity: "Guest", details: { count: guests.length } });
  return guests.length;
}

export async function purgeExpired(): Promise<void> {
  const now = new Date();
  const yearAgo = new Date(now.getTime() - 365 * 86_400_000);
  await prisma.session.deleteMany({ where: { expiresAt: { lte: now } } });
  await prisma.rateLimit.deleteMany({ where: { resetAt: { lte: now } } });
  await prisma.contactMessage.deleteMany({ where: { createdAt: { lt: yearAgo } } });
  await prisma.emailLog.deleteMany({ where: { bookingId: null, createdAt: { lt: yearAgo } } });
}

/** Passage périodique, lancé par le serveur ou par /api/cron/sync. */
export async function runPeriodicTasks() {
  const expired = await expireStaleBookings();
  const sync = await syncDueSources();
  await purgeExpired();
  const anonymized = await anonymizeOldGuests();
  return { expired, anonymized, sync };
}
