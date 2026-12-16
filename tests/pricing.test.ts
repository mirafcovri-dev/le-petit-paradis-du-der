import { describe, expect, it } from "vitest";
import { addMonths, listNights, nightsBetween, overlaps, toParisDate } from "@/lib/dates";
import { centsToInput, parseEuros, percentOf } from "@/lib/money";
import { computeQuote, type PricingConfig } from "@/lib/pricing/quote";
import { findRate, findRateOverlap, type Rate } from "@/lib/pricing/rates";

const rate = (label: string, price: number, start: string, end: string, extra: Partial<Rate> = {}): Rate => ({
  label, season: "LOW", pricePerNightCents: price, minNights: 2, startDate: start, endDate: end, recurring: true, ...extra,
});
const rates = [
  rate("Basse", 6000, "2026-11-01", "2026-03-31"),
  rate("Moyenne", 8050, "2026-04-01", "2026-06-30"),
  rate("Haute", 11000, "2026-07-01", "2026-08-31", { minNights: 5 }),
  rate("Automne", 8050, "2026-09-01", "2026-10-31"),
];
const config: PricingConfig = { rates, cleaningFeeCents: 6000, cleaningMandatory: false, touristTaxPerAdultCents: 60, depositPercent: 30, minNights: 2, maxGuests: 6 };
const stay = { arrival: "2027-06-28", departure: "2027-07-03", adults: 2, children: 1, withCleaning: true };

describe("dates", () => {
  it("exclut la nuit du départ, y compris aux changements d'heure", () => {
    expect(listNights("2027-03-27", "2027-03-29")).toEqual(["2027-03-27", "2027-03-28"]);
    expect(nightsBetween("2026-10-24", "2026-10-26")).toBe(2);
  });
  it("accepte un départ et une arrivée le même jour", () => {
    expect(overlaps({ start: "2027-05-01", end: "2027-05-05" }, { start: "2027-05-05", end: "2027-05-08" })).toBe(false);
    expect(overlaps({ start: "2027-05-01", end: "2027-05-05" }, { start: "2027-05-04", end: "2027-05-08" })).toBe(true);
  });
  it("raisonne en heure de Paris", () => {
    expect(toParisDate(new Date("2027-07-14T22:30:00Z"))).toBe("2027-07-15");
    expect(toParisDate(new Date("2027-01-14T22:30:00Z"))).toBe("2027-01-14");
  });
  it("borne la fin de mois", () => expect(addMonths("2027-01-31", 1)).toBe("2027-02-28"));
});

describe("montants", () => {
  it("lit les saisies françaises sans erreur d'arrondi", () => {
    expect(parseEuros("89,90")).toBe(8990);
    expect(parseEuros("1 250 €")).toBe(125000);
    expect(parseEuros("0.1")).toBe(10);
    for (const bad of ["-5", "abc", "1,234", ""]) expect(parseEuros(bad)).toBeNull();
    expect(centsToInput(8905)).toBe("89,05");
  });
  it("arrondit au centime", () => expect(percentOf(3335, 30)).toBe(1001));
});

describe("saisons", () => {
  it("gère une période qui passe le Nouvel An", () => {
    for (const night of ["2026-12-31", "2027-01-01", "2028-02-29"]) expect(findRate(rates, night)?.label).toBe("Basse");
  });
  it("donne priorité à une période datée", () => {
    const special = rate("Noël", 15000, "2026-12-24", "2026-12-26", { recurring: false });
    expect(findRate([...rates, special], "2026-12-25")?.label).toBe("Noël");
    expect(findRate([...rates, special], "2027-12-25")?.label).toBe("Basse");
  });
  it("détecte les chevauchements de même nature", () => {
    expect(findRateOverlap(rates[0]!, rate("X", 1, "2026-03-30", "2026-04-10"))).not.toBeNull();
    expect(findRateOverlap(rates[0]!, rates[1]!)).toBeNull();
  });
});

describe("devis", () => {
  it("additionne chaque nuit à son tarif, puis ménage, taxe, acompte et solde", () => {
    const q = computeQuote(stay, config);
    expect(q.breakdown).toEqual([
      { label: "Moyenne", nights: 3, pricePerNightCents: 8050, totalCents: 24150 },
      { label: "Haute", nights: 2, pricePerNightCents: 11000, totalCents: 22000 },
    ]);
    expect(q).toMatchObject({ accommodationCents: 46150, cleaningCents: 6000, touristTaxCents: 600, totalCents: 52750, depositCents: 15825, balanceCents: 36925 });
    expect(q.depositCents + q.balanceCents).toBe(q.totalCents);
  });
  it("rend le ménage facultatif ou obligatoire", () => {
    expect(computeQuote({ ...stay, withCleaning: false }, config).cleaningCents).toBe(0);
    expect(computeQuote({ ...stay, withCleaning: false }, { ...config, cleaningMandatory: true }).cleaningCents).toBe(6000);
  });
  it("refuse plus de six voyageurs, zéro adulte et les dates inversées", () => {
    expect(() => computeQuote({ ...stay, adults: 4, children: 3 }, config)).toThrow(/6 personnes/);
    expect(() => computeQuote({ ...stay, adults: 0 }, config)).toThrow(/adulte/);
    expect(() => computeQuote({ ...stay, departure: stay.arrival }, config)).toThrow(/après/);
  });
  it("impose la durée minimale de la saison d'arrivée", () => {
    expect(() => computeQuote({ ...stay, arrival: "2027-07-10", departure: "2027-07-13" }, config)).toThrow(/5 nuits/);
  });
  it("refuse une nuit sans tarif", () => {
    expect(() => computeQuote(stay, { ...config, rates: rates.slice(0, 2) })).toThrow(/Aucun tarif/);
  });
});
