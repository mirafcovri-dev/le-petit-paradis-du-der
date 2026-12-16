import type { PublicCalendar } from "@/lib/availability/selection";
import { addDays, addMonths, listNights, today, type IsoDate } from "@/lib/dates";
import { findRate } from "@/lib/pricing/rates";
import { requiredMinNights } from "@/lib/pricing/quote";
import { prisma, type Tx } from "@/lib/prisma";
import { expireStaleBookings } from "./bookings";
import { getPricingConfig, getSettings } from "./settings";

/** Ce qui occupe une période, toutes sources confondues. */
export async function findOccupancy(start: IsoDate, end: IsoDate, db: Tx = prisma) {
  const [nights, external] = await Promise.all([
    db.occupiedNight.findMany({ where: { night: { gte: start, lt: end } }, orderBy: { night: "asc" } }),
    db.externalEvent.findMany({ where: { startDate: { lt: end }, endDate: { gt: start }, source: { active: true } } }),
  ]);
  return { nights, external };
}

export async function getPublicCalendar(): Promise<PublicCalendar> {
  await expireStaleBookings();
  const [settings, config] = await Promise.all([getSettings(), getPricingConfig()]);
  const firstDay = today();
  const lastDay = addMonths(firstDay, settings.bookingHorizonMonths);
  const { nights, external } = await findOccupancy(firstDay, lastDay);

  const unavailable = new Set(nights.map((n) => n.night));
  for (const event of external) {
    const start = event.startDate > firstDay ? event.startDate : firstDay;
    const end = event.endDate < lastDay ? event.endDate : lastDay;
    for (const night of listNights(start, end)) unavailable.add(night);
  }

  const minNightsByArrival: Record<IsoDate, number> = {};
  for (let day = firstDay; day < lastDay; day = addDays(day, 1)) {
    if (!findRate(config.rates, day)) unavailable.add(day);
    const min = requiredMinNights(config, day);
    if (min > config.minNights) minNightsByArrival[day] = min;
  }
  return { firstDay, lastDay, unavailable: [...unavailable].sort(), minNights: config.minNights, minNightsByArrival };
}
