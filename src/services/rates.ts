import { AppError } from "@/lib/errors";
import { formatDate } from "@/lib/dates";
import { findRateOverlap, type Rate } from "@/lib/pricing/rates";
import { prisma } from "@/lib/prisma";
import { logAudit } from "./audit";

export async function saveRate(id: string | null, rate: Rate, userId: string) {
  if (rate.endDate < rate.startDate && !rate.recurring) throw new AppError("VALIDATION", "La date de fin doit suivre la date de début.");
  await prisma.$transaction(async (tx) => {
    const others = await tx.seasonalRate.findMany({ where: id ? { id: { not: id } } : {} });
    for (const other of others) {
      const night = findRateOverlap(rate, other);
      if (!night) continue;
      const when = rate.recurring ? formatDate(night).replace(/ \d{4}$/, "") : formatDate(night);
      throw new AppError("CONFLICT", `Cette période chevauche « ${other.label} » (nuit du ${when}). Ajustez les dates.`);
    }
    const saved = id ? await tx.seasonalRate.update({ where: { id }, data: { ...rate, isDemo: false } }) : await tx.seasonalRate.create({ data: rate });
    await logAudit({ action: id ? "rate.updated" : "rate.created", entity: "SeasonalRate", entityId: saved.id, userId, details: { pricePerNightCents: rate.pricePerNightCents, startDate: rate.startDate, endDate: rate.endDate } }, tx);
  });
}

export async function deleteRate(id: string, userId: string) {
  const { count } = await prisma.seasonalRate.deleteMany({ where: { id } });
  if (count === 0) throw new AppError("NOT_FOUND", "Cette période n'existe plus.");
  await logAudit({ action: "rate.deleted", entity: "SeasonalRate", entityId: id, userId });
}
