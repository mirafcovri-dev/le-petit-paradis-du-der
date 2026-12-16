import { addDays, nightsBetween, type IsoDate } from "../dates";

/** Calendrier public : nuits prises et durées minimales, sans jamais dire pourquoi une nuit est prise. */
export interface PublicCalendar {
  firstDay: IsoDate;
  /** Dernière date de départ possible. */
  lastDay: IsoDate;
  unavailable: IsoDate[];
  minNights: number;
  /** Seulement les jours d'arrivée dont la durée minimale dépasse `minNights`. */
  minNightsByArrival: Record<IsoDate, number>;
}

export const minNightsFor = (cal: PublicCalendar, arrival: IsoDate) => cal.minNightsByArrival[arrival] ?? cal.minNights;

/** Dernière date de départ atteignable : la première nuit prise peut être un jour de départ. */
export function latestDeparture(cal: PublicCalendar, taken: ReadonlySet<IsoDate>, arrival: IsoDate): IsoDate {
  let day = arrival;
  while (day < cal.lastDay && !taken.has(day)) day = addDays(day, 1);
  return day;
}

export function canArrive(cal: PublicCalendar, taken: ReadonlySet<IsoDate>, day: IsoDate): boolean {
  if (day < cal.firstDay || day >= cal.lastDay || taken.has(day)) return false;
  const min = minNightsFor(cal, day);
  for (let i = 1; i < min; i++) {
    const night = addDays(day, i);
    if (night >= cal.lastDay || taken.has(night)) return false;
  }
  return true;
}

export function canDepart(cal: PublicCalendar, taken: ReadonlySet<IsoDate>, arrival: IsoDate, day: IsoDate): boolean {
  return nightsBetween(arrival, day) >= minNightsFor(cal, arrival) && day <= latestDeparture(cal, taken, arrival);
}
