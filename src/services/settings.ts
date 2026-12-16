import type { PricingConfig } from "@/lib/pricing/quote";
import { prisma, type Tx } from "@/lib/prisma";

export async function getSettings(db: Tx = prisma) {
  return (
    (await db.propertySettings.findUnique({ where: { id: "default" } })) ??
    (await db.propertySettings.upsert({ where: { id: "default" }, create: { id: "default" }, update: {} }))
  );
}

export async function getPricingConfig(db: Tx = prisma): Promise<PricingConfig & { demoPricing: boolean }> {
  const [settings, rates] = await Promise.all([getSettings(db), db.seasonalRate.findMany({ orderBy: { startDate: "asc" } })]);
  return {
    rates,
    cleaningFeeCents: settings.cleaningFeeCents,
    cleaningMandatory: settings.cleaningMandatory,
    touristTaxPerAdultCents: settings.touristTaxPerAdultCents,
    depositPercent: settings.depositPercent,
    minNights: settings.minNights,
    maxGuests: settings.maxGuests,
    demoPricing: settings.demoPricing,
  };
}
