import { addDays, type IsoDate } from "../dates";

export type SeasonCode = "LOW" | "MID" | "HIGH";

export const SEASON_LABELS: Record<SeasonCode, string> = {
  LOW: "Basse saison",
  MID: "Moyenne saison",
  HIGH: "Haute saison",
};

export interface Rate {
  label: string;
  season: SeasonCode;
  pricePerNightCents: number;
  minNights: number;
  startDate: IsoDate;
  /** Dernière nuit incluse. */
  endDate: IsoDate;
  recurring: boolean;
}

export function rateCovers(rate: Pick<Rate, "startDate" | "endDate" | "recurring">, night: IsoDate): boolean {
  if (!rate.recurring) return rate.startDate <= night && night <= rate.endDate;
  const [start, end, day] = [rate.startDate.slice(5), rate.endDate.slice(5), night.slice(5)];
  // Une période comme 1er novembre → 31 mars passe le Nouvel An.
  return start <= end ? start <= day && day <= end : day >= start || day <= end;
}

/** Une période datée (année précise) l'emporte sur une période qui revient chaque année. */
export function findRate<T extends Rate>(rates: readonly T[], night: IsoDate): T | undefined {
  return rates.find((r) => !r.recurring && rateCovers(r, night)) ?? rates.find((r) => r.recurring && rateCovers(r, night));
}

/** Première nuit commune à deux périodes de même nature, sinon null. */
export function findRateOverlap(a: Omit<Rate, "label">, b: Omit<Rate, "label">): IsoDate | null {
  if (a.recurring !== b.recurring) return null;
  if (!a.recurring) {
    const start = a.startDate > b.startDate ? a.startDate : b.startDate;
    const end = a.endDate < b.endDate ? a.endDate : b.endDate;
    return start <= end ? start : null;
  }
  // Année bissextile de référence : couvre aussi le 29 février.
  for (let i = 0, day = "2028-01-01"; i < 366; i++, day = addDays(day, 1)) {
    if (rateCovers(a, day) && rateCovers(b, day)) return day;
  }
  return null;
}
