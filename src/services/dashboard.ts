import { addDays, listNights, today } from "@/lib/dates";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { findOccupancy } from "./availability";
import { bookingInclude, expireStaleBookings } from "./bookings";
import { countDemoData } from "./demo";
import { findConflicts } from "./ical-sync";
import { getSettings } from "./settings";

const OCCUPANCY_DAYS = 90;

export async function getDashboard() {
  await expireStaleBookings();
  const now = today();
  const horizon = addDays(now, OCCUPANCY_DAYS);
  const [settings, pending, arrivals, departures, upcoming, conflicts, sources, messages, occupancy, issues, failedEmails, demoItems] = await Promise.all([
    getSettings(),
    prisma.booking.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: bookingInclude }),
    prisma.booking.findMany({ where: { status: "CONFIRMED", arrival: { gte: now } }, orderBy: { arrival: "asc" }, take: 3, include: bookingInclude }),
    prisma.booking.findMany({ where: { status: "CONFIRMED", departure: { gte: now }, arrival: { lte: now } }, orderBy: { departure: "asc" }, include: bookingInclude }),
    prisma.booking.findMany({ where: { status: "CONFIRMED", arrival: { gte: now } }, include: { price: true } }),
    findConflicts(),
    prisma.icalSource.findMany({ where: { active: true, isDemo: false } }),
    prisma.contactMessage.findMany({ where: { readAt: null }, orderBy: { createdAt: "desc" }, take: 10 }),
    findOccupancy(now, horizon),
    prisma.maintenanceIssue.count({ where: { status: { not: "RESOLVED" } } }),
    prisma.emailLog.count({ where: { status: "FAILED", createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } } }),
    countDemoData(),
  ]);

  const blocked = new Set(occupancy.nights.filter((n) => n.blockedDateId).map((n) => n.night));
  const sold = new Set(occupancy.nights.filter((n) => n.bookingId).map((n) => n.night));
  for (const e of occupancy.external) {
    if (e.kind !== "RESERVATION") continue;
    for (const night of listNights(e.startDate > now ? e.startDate : now, e.endDate < horizon ? e.endDate : horizon)) sold.add(night);
  }
  const open = OCCUPANCY_DAYS - [...blocked].filter((n) => !sold.has(n)).length;
  const sum = (list: typeof upcoming) => list.reduce((total, b) => total + (b.price?.totalCents ?? 0), 0);

  return {
    pending, arrivals, departures, conflicts, messages, issues, failedEmails, sources, demoItems,
    demoUpcoming: upcoming.filter((b) => b.isDemo).length,
    upcomingCount: upcoming.length,
    revenueCents: sum(upcoming),
    demoRevenueCents: sum(upcoming.filter((b) => b.isDemo || b.price?.isDemoPricing)),
    occupancyPercent: open > 0 ? Math.round((sold.size / open) * 100) : 0,
    occupancyDays: OCCUPANCY_DAYS,
    demoPricing: settings.demoPricing,
    ownerEmailMissing: !settings.ownerEmail,
    smtpMissing: !env.smtp,
  };
}
