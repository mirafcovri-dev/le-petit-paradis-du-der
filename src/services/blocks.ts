import { addMonths, listNights, today, type IsoDate } from "@/lib/dates";
import { AppError, isUniqueViolation } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { logAudit } from "./audit";
import { expireStaleBookings } from "./bookings";

export async function createBlock(input: { startDate: IsoDate; endDate: IsoDate; reason?: string }, userId?: string, isDemo = false) {
  const { startDate, endDate } = input;
  if (endDate <= startDate) throw new AppError("VALIDATION", "La date de fin doit être après la date de début.");
  if (startDate < today()) throw new AppError("VALIDATION", "Le blocage ne peut pas commencer dans le passé.");
  if (endDate > addMonths(today(), 36)) throw new AppError("VALIDATION", "Le blocage ne peut pas dépasser trois ans.");
  await expireStaleBookings();
  try {
    return await prisma.$transaction(async (tx) => {
      const block = await tx.blockedDate.create({ data: { startDate, endDate, reason: input.reason || null, isDemo } });
      await tx.occupiedNight.createMany({ data: listNights(startDate, endDate).map((night) => ({ night, blockedDateId: block.id })) });
      await logAudit({ action: "block.created", entity: "BlockedDate", entityId: block.id, userId, details: { startDate, endDate } }, tx);
      return block;
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("CONFLICT", "Cette période contient déjà une réservation, une demande ou un blocage.");
    throw error;
  }
}

export async function deleteBlock(id: string, userId: string) {
  const { count } = await prisma.blockedDate.deleteMany({ where: { id } });
  if (count === 0) throw new AppError("NOT_FOUND", "Ce blocage a déjà été supprimé.");
  await logAudit({ action: "block.deleted", entity: "BlockedDate", entityId: id, userId });
}
