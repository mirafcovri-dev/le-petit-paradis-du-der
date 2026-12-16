import { addMonths, listNights, type IsoDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { expireStaleBookings } from "./bookings";

export type PlanningKind = "direct" | "pending" | "airbnb" | "blocked";

export interface PlanningPeriod {
  id: string;
  kind: PlanningKind;
  title: string;
  start: IsoDate;
  end: IsoDate;
  bookingId?: string;
  blockId?: string;
  isDemo: boolean;
}

/** Toutes les occupations d'un mois (`month` = "AAAA-MM-01"), et la grille qui commence un lundi. */
export async function getPlanning(month: IsoDate) {
  await expireStaleBookings();
  const nextMonth = addMonths(month, 1);
  const started = { lt: nextMonth };
  const ends = { gt: month };

  const [bookings, blocks, events] = await Promise.all([
    prisma.booking.findMany({ where: { status: { in: ["PENDING", "CONFIRMED"] }, arrival: started, departure: ends }, include: { guest: true } }),
    prisma.blockedDate.findMany({ where: { startDate: started, endDate: ends } }),
    prisma.externalEvent.findMany({ where: { startDate: started, endDate: ends, source: { active: true } }, include: { source: true } }),
  ]);

  const periods: PlanningPeriod[] = [
    ...bookings.map((b): PlanningPeriod => ({ id: b.id, bookingId: b.id, kind: b.status === "PENDING" ? "pending" : "direct", title: `${b.guest.firstName} ${b.guest.lastName}`, start: b.arrival, end: b.departure, isDemo: b.isDemo })),
    ...events.map((e): PlanningPeriod => ({ id: e.id, kind: "airbnb", title: e.kind === "RESERVATION" ? `Réservation ${e.source.name}` : `Dates fermées sur ${e.source.name}`, start: e.startDate, end: e.endDate, isDemo: e.isDemo })),
    ...blocks.map((b): PlanningPeriod => ({ id: b.id, blockId: b.id, kind: "blocked", title: b.reason ?? "Dates bloquées", start: b.startDate, end: b.endDate, isDemo: b.isDemo })),
  ].sort((a, b) => a.start.localeCompare(b.start));

  const byNight = new Map<IsoDate, PlanningPeriod[]>();
  for (const p of periods) {
    for (const night of listNights(p.start > month ? p.start : month, p.end < nextMonth ? p.end : nextMonth)) byNight.set(night, [...(byNight.get(night) ?? []), p]);
  }
  return {
    leadingBlanks: (new Date(`${month}T00:00:00Z`).getUTCDay() + 6) % 7,
    days: listNights(month, nextMonth),
    periods,
    byNight,
    previous: addMonths(month, -1),
    next: nextMonth,
  };
}
