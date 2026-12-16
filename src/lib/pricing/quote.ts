import { formatDate, listNights, type IsoDate } from "../dates";
import { AppError } from "../errors";
import { percentOf } from "../money";
import { findRate, type Rate } from "./rates";

export interface PricingConfig {
  rates: readonly Rate[];
  cleaningFeeCents: number;
  cleaningMandatory: boolean;
  touristTaxPerAdultCents: number;
  depositPercent: number;
  minNights: number;
  maxGuests: number;
}

export interface QuoteInput {
  arrival: IsoDate;
  departure: IsoDate;
  adults: number;
  children: number;
  withCleaning: boolean;
}

export interface QuoteLine {
  label: string;
  nights: number;
  pricePerNightCents: number;
  totalCents: number;
}

export interface Quote {
  nights: number;
  breakdown: QuoteLine[];
  accommodationCents: number;
  cleaningCents: number;
  touristTaxCents: number;
  totalCents: number;
  depositPercent: number;
  depositCents: number;
  balanceCents: number;
}

export function requiredMinNights(config: Pick<PricingConfig, "rates" | "minNights">, arrival: IsoDate): number {
  return Math.max(config.minNights, findRate(config.rates, arrival)?.minNights ?? 1);
}

export interface QuoteOptions {
  /** Réservations saisies par les propriétaires : durée minimale non imposée. */
  ignoreMinNights?: boolean;
  /** Montant d'hébergement convenu, à la place du calcul saisonnier. */
  accommodationOverrideCents?: number;
}

/** Calcul officiel du prix. Exécuté côté serveur ; le navigateur ne fait qu'afficher le résultat. */
export function computeQuote(input: QuoteInput, config: PricingConfig, options: QuoteOptions = {}): Quote {
  const nights = listNights(input.arrival, input.departure);
  if (nights.length === 0) throw new AppError("VALIDATION", "La date de départ doit être après la date d'arrivée.");
  if (input.adults < 1) throw new AppError("VALIDATION", "Le séjour doit compter au moins un adulte.");
  if (input.adults + input.children > config.maxGuests) {
    throw new AppError("VALIDATION", `Le mobil-home accueille ${config.maxGuests} personnes au maximum.`);
  }

  const min = requiredMinNights(config, input.arrival);
  if (!options.ignoreMinNights && nights.length < min) {
    throw new AppError("VALIDATION", `À cette période, le séjour minimum est de ${min} nuits.`);
  }

  const lines = new Map<string, QuoteLine>();
  if (options.accommodationOverrideCents === undefined) {
    for (const night of nights) {
      const rate = findRate(config.rates, night);
      if (!rate) throw new AppError("UNAVAILABLE", `Aucun tarif n'est défini pour la nuit du ${formatDate(night)}.`);
      const key = `${rate.label}|${rate.pricePerNightCents}`;
      const line = lines.get(key) ?? { label: rate.label, nights: 0, pricePerNightCents: rate.pricePerNightCents, totalCents: 0 };
      line.nights += 1;
      line.totalCents += rate.pricePerNightCents;
      lines.set(key, line);
    }
  }

  const breakdown = [...lines.values()];
  const accommodationCents = options.accommodationOverrideCents ?? breakdown.reduce((sum, l) => sum + l.totalCents, 0);
  const cleaningCents = config.cleaningMandatory || input.withCleaning ? config.cleaningFeeCents : 0;
  // Les mineurs sont exonérés de taxe de séjour.
  const touristTaxCents = config.touristTaxPerAdultCents * input.adults * nights.length;
  const totalCents = accommodationCents + cleaningCents + touristTaxCents;
  const depositCents = percentOf(totalCents, config.depositPercent);

  return {
    nights: nights.length,
    breakdown,
    accommodationCents,
    cleaningCents,
    touristTaxCents,
    totalCents,
    depositPercent: config.depositPercent,
    depositCents,
    balanceCents: totalCents - depositCents,
  };
}
