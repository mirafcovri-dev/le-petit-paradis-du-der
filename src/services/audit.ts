import type { Prisma } from "@/generated/prisma/client";
import { prisma, type Tx } from "@/lib/prisma";

interface AuditEntry {
  action: string;
  entity: string;
  entityId?: string;
  userId?: string;
  /** Ni secret, ni coordonnées de voyageur. */
  details?: Prisma.InputJsonObject;
}

export const logAudit = (entry: AuditEntry, db: Tx = prisma) => db.auditLog.create({ data: entry });
