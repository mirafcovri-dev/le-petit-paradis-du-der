/**
 * Données de démonstration, toutes marquées isDemo et entièrement fictives.
 *   npm run db:seed         ajoute la démonstration si elle est absente
 *   npm run db:reset-demo   la recrée à neuf
 *   npm run db:clear-demo   la supprime
 * Les vraies réservations et les vrais réglages ne sont jamais touchés.
 */
import "../scripts/load-env";
import { addDays, listNights, today } from "../src/lib/dates";

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { clearDemoData } = await import("../src/services/demo");
  const { computeQuote } = await import("../src/lib/pricing/quote");
  const { getPricingConfig, getSettings } = await import("../src/services/settings");
  const { saveAirbnbSource } = await import("../src/services/ical-sync");
  const { env } = await import("../src/lib/env");
  const mode = process.argv[2];

  try {
    if (env.isProduction && mode !== "--clear") throw new Error("Données de démonstration refusées en production (NODE_ENV=production).");
    if (mode === "--clear" || mode === "--reset") {
      await clearDemoData();
      console.log("Données de démonstration supprimées.");
      if (mode === "--clear") return;
    }
    if ((await prisma.booking.count({ where: { isDemo: true } })) > 0) {
      console.log("Les données de démonstration sont déjà présentes (npm run db:reset-demo pour les recréer).");
      return;
    }

    const firstInstall = (await prisma.propertySettings.count()) === 0;
    await getSettings();
    if (firstInstall) {
      await prisma.propertySettings.update({
        where: { id: "default" },
        data: { cleaningFeeCents: 6000, touristTaxPerAdultCents: 60, depositPercent: 30, minNights: 2, demoPricing: true },
      });
    }

    if ((await prisma.seasonalRate.count()) === 0) {
      const rate = (label: string, season: "LOW" | "MID" | "HIGH", euros: number, minNights: number, start: string, end: string) => ({
        label, season, pricePerNightCents: euros * 100, minNights, startDate: `2026-${start}`, endDate: `2026-${end}`, recurring: true, isDemo: true,
      });
      await prisma.seasonalRate.createMany({
        data: [
          rate("Basse saison (hiver)", "LOW", 60, 2, "11-01", "03-31"),
          rate("Moyenne saison (printemps)", "MID", 80, 2, "04-01", "06-30"),
          rate("Haute saison (été)", "HIGH", 110, 5, "07-01", "08-31"),
          rate("Moyenne saison (automne)", "MID", 80, 2, "09-01", "10-31"),
        ],
      });
    }

    if ((await prisma.cleaningTask.count({ where: { logisticsId: null } })) === 0) {
      const labels = ["Nettoyage général", "Nettoyage de la cuisine", "Nettoyage des sanitaires", "Nettoyage des chambres", "Vérification du réfrigérateur", "Vérification des équipements", "Vérification de la terrasse", "Vérification finale"];
      await prisma.cleaningTask.createMany({ data: labels.map((label, position) => ({ label, position })) });
    }
    if ((await prisma.linenInventory.count()) === 0) {
      const linen: [string, number, number][] = [["Draps", 10, 10], ["Serviettes", 14, 12], ["Torchons", 4, 6], ["Couettes", 5, 5], ["Oreillers", 8, 6]];
      await prisma.linenInventory.createMany({ data: linen.map(([label, quantity, minimum]) => ({ label, quantity, minimum, isDemo: true })) });
    }

    const base = today();
    const config = await getPricingConfig();
    const template = await prisma.cleaningTask.findMany({ where: { logisticsId: null }, orderBy: { position: "asc" } });
    const bookings = [
      { n: 1, offset: 9, nights: 4, adults: 2, children: 2, status: "CONFIRMED" as const },
      { n: 2, offset: 24, nights: 3, adults: 4, children: 0, status: "PENDING" as const },
      { n: 3, offset: 45, nights: 7, adults: 2, children: 3, status: "CONFIRMED" as const },
      { n: 4, offset: 60, nights: 5, adults: 2, children: 0, status: "CANCELLED" as const },
    ];
    for (const b of bookings) {
      const stay = { arrival: addDays(base, b.offset), departure: addDays(base, b.offset + b.nights), adults: b.adults, children: b.children };
      const nights = listNights(stay.arrival, stay.departure);
      const busy = await prisma.occupiedNight.count({ where: { night: { in: nights } } });
      if (busy) continue;
      const { nights: count, breakdown, ...amounts } = computeQuote({ ...stay, withCleaning: true }, config, { ignoreMinNights: true });
      await prisma.booking.create({
        data: {
          reference: `DEMO-${b.n}`, ...stay, status: b.status, isDemo: true,
          confirmedAt: b.status === "CONFIRMED" ? new Date() : null,
          closedAt: b.status === "CANCELLED" ? new Date() : null,
          // Les demandes de démonstration restent longtemps en attente pour pouvoir être essayées.
          holdExpiresAt: b.status === "PENDING" ? new Date(Date.now() + 20 * 86_400_000) : null,
          guest: { create: { firstName: "Voyageur", lastName: `Démonstration ${b.n}`, email: `demo${b.n}@example.com`, phone: "00 00 00 00 00" } },
          price: { create: { ...amounts, nights: count, breakdown: breakdown.map((l) => ({ ...l })), isDemoPricing: true } },
          ...(b.status === "CANCELLED" ? {} : { nights: { create: nights.map((night) => ({ night })) } }),
          ...(b.status === "CONFIRMED" ? { logistics: { create: { arrivalTime: "16:00", departureTime: "10:00", tasks: { create: template.map(({ label, position }) => ({ label, position, isDemo: true })) } } } } : {}),
        },
      });
    }

    const block = { startDate: addDays(base, 33), endDate: addDays(base, 36) };
    const blockNights = listNights(block.startDate, block.endDate);
    if ((await prisma.occupiedNight.count({ where: { night: { in: blockNights } } })) === 0) {
      await prisma.blockedDate.create({ data: { ...block, reason: "Démonstration : entretien", isDemo: true, nights: { create: blockNights.map((night) => ({ night })) } } });
    }

    await prisma.icalSource.create({
      data: {
        name: "Airbnb (démonstration)", isDemo: true,
        events: {
          create: [
            { externalKey: "demo-1", summary: "Reserved (démonstration)", startDate: addDays(base, 15), endDate: addDays(base, 19), isDemo: true },
            { externalKey: "demo-2", summary: "Reserved (démonstration)", startDate: addDays(base, 70), endDate: addDays(base, 77), isDemo: true },
          ],
        },
      },
    });
    await prisma.maintenanceIssue.create({ data: { title: "Démonstration : ampoule de la terrasse à changer", isDemo: true } });

    if (env.airbnbIcalUrl && (await prisma.icalSource.count({ where: { platform: "AIRBNB", isDemo: false } })) === 0) {
      await saveAirbnbSource(env.airbnbIcalUrl);
      console.log("Calendrier Airbnb enregistré depuis AIRBNB_ICAL_URL.");
    }
    console.log("Données de démonstration ajoutées. Elles sont fictives et signalées comme telles.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
