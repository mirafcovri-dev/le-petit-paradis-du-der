/**
 * Dates de séjour : chaînes "AAAA-MM-JJ", sans heure ni fuseau.
 * Elles se comparent avec < et >, et ne glissent jamais d'un jour au changement d'heure.
 * Un séjour occupe les nuits [arrivée, départ[ : la date de départ est exclusive.
 */
export type IsoDate = string;

const DAY_MS = 86_400_000;
export const TIME_ZONE = "Europe/Paris";

const toUtc = (date: IsoDate) => Date.parse(`${date}T00:00:00Z`);

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toUtc(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(value);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function addMonths(date: IsoDate, months: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

export function nightsBetween(arrival: IsoDate, departure: IsoDate): number {
  return Math.round((toUtc(departure) - toUtc(arrival)) / DAY_MS);
}

/** Nuits occupées, départ exclu. */
export function listNights(arrival: IsoDate, departure: IsoDate): IsoDate[] {
  return Array.from({ length: Math.max(0, nightsBetween(arrival, departure)) }, (_, i) => addDays(arrival, i));
}

/** Vrai si deux périodes à fin exclusive se chevauchent (départ et arrivée le même jour : non). */
export function overlaps(a: { start: IsoDate; end: IsoDate }, b: { start: IsoDate; end: IsoDate }): boolean {
  return a.start < b.end && b.start < a.end;
}

const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** Jour calendaire à Paris pour un instant donné. */
export const toParisDate = (instant: Date): IsoDate => parisDay.format(instant);
export const today = (): IsoDate => toParisDate(new Date());

/** « 1 juillet » s'écrit « 1er juillet ». */
const ordinal = (text: string) => text.replace(/(^|\s)1(?=\s)/, "$11er");

function formatter(options: Intl.DateTimeFormatOptions) {
  const f = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...options });
  return (date: IsoDate) => ordinal(f.format(new Date(toUtc(date))));
}
export const formatDate = formatter({ day: "numeric", month: "long", year: "numeric" });
export const formatDateLong = formatter({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const formatDateShort = formatter({ day: "numeric", month: "short" });

const dateTime = new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const formatDateTime = (instant: Date) => ordinal(dateTime.format(instant));

/** Conversion avec les objets Date locaux attendus par le calendrier du navigateur. */
export const fromLocalDate = (d: Date): IsoDate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function toLocalDate(date: IsoDate): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}
