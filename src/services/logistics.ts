import type { z } from "zod";
import { today } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import type { inspectionSchema, issueSchema, linenSchema, logisticsSchema } from "@/lib/validation/admin";
import { logAudit } from "./audit";

export async function getLogisticsOverview() {
  const [stays, template, linen, issues, inspections] = await Promise.all([
    prisma.booking.findMany({
      where: { status: "CONFIRMED", departure: { gte: today() }, logistics: { isNot: null } },
      orderBy: { arrival: "asc" },
      take: 10,
      include: { guest: true, logistics: { include: { tasks: { orderBy: { position: "asc" } } } } },
    }),
    prisma.cleaningTask.findMany({ where: { logisticsId: null }, orderBy: { position: "asc" } }),
    prisma.linenInventory.findMany({ orderBy: { label: "asc" } }),
    prisma.maintenanceIssue.findMany({ where: { status: { not: "RESOLVED" } }, orderBy: { createdAt: "desc" } }),
    prisma.inspection.findMany({ orderBy: [{ inspectedOn: "desc" }, { createdAt: "desc" }], take: 10 }),
  ]);
  return { stays, template, linen, issues, inspections };
}

export const updateLogistics = ({ id, ...data }: z.output<typeof logisticsSchema>) =>
  prisma.stayLogistics.update({ where: { id }, data: { ...data, instructions: data.instructions || null } });

/** Coche une tâche d'un séjour et fait avancer l'état de préparation. */
export async function toggleTask(id: string, done: boolean) {
  const task = await prisma.cleaningTask.findUnique({ where: { id } });
  if (!task?.logisticsId) throw new AppError("NOT_FOUND", "Cette tâche n'existe plus.");
  const { logisticsId } = task;
  await prisma.$transaction(async (tx) => {
    await tx.cleaningTask.update({ where: { id }, data: { doneAt: done ? new Date() : null } });
    const tasks = await tx.cleaningTask.findMany({ where: { logisticsId } });
    const count = tasks.filter((t) => t.doneAt).length;
    await tx.stayLogistics.update({ where: { id: logisticsId }, data: { preparation: count === 0 ? "TODO" : count === tasks.length ? "READY" : "IN_PROGRESS" } });
  });
}

export async function addTemplateTask(label: string) {
  const last = await prisma.cleaningTask.findFirst({ where: { logisticsId: null }, orderBy: { position: "desc" } });
  await prisma.cleaningTask.create({ data: { label, position: (last?.position ?? -1) + 1 } });
}
export const removeTemplateTask = (id: string) => prisma.cleaningTask.deleteMany({ where: { id, logisticsId: null } });

export async function saveLinen({ id, ...data }: z.output<typeof linenSchema>) {
  if (id) await prisma.linenInventory.update({ where: { id }, data: { ...data, isDemo: false } });
  else await prisma.linenInventory.upsert({ where: { label: data.label }, create: data, update: data });
}

export const addIssue = (data: z.output<typeof issueSchema>) => prisma.maintenanceIssue.create({ data });

export async function resolveIssue(id: string, userId: string) {
  await prisma.maintenanceIssue.update({ where: { id }, data: { status: "RESOLVED", resolvedAt: new Date() } });
  await logAudit({ action: "issue.resolved", entity: "MaintenanceIssue", entityId: id, userId });
}

export async function addInspection({ logisticsId, ...data }: z.output<typeof inspectionSchema>, userId: string) {
  const inspection = await prisma.inspection.create({ data: { ...data, logisticsId: logisticsId || null } });
  await logAudit({ action: "inspection.created", entity: "Inspection", entityId: inspection.id, userId });
}
