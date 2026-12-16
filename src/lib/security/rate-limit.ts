import { AppError } from "../errors";
import { prisma } from "../prisma";
import { sha256 } from "./crypto";

interface Limit {
  max: number;
  windowSeconds: number;
}

export const LIMITS = {
  loginPerIp: { max: 20, windowSeconds: 15 * 60 },
  loginPerAccount: { max: 8, windowSeconds: 15 * 60 },
  booking: { max: 8, windowSeconds: 60 * 60 },
  contact: { max: 5, windowSeconds: 60 * 60 },
  quote: { max: 120, windowSeconds: 60 },
  checkout: { max: 10, windowSeconds: 10 * 60 },
} satisfies Record<string, Limit>;

/** Compteur en base : il survit aux redémarrages. La clé est hachée (une IP est une donnée personnelle). */
export async function enforceRateLimit(scope: keyof typeof LIMITS, identifier: string): Promise<void> {
  const { max, windowSeconds } = LIMITS[scope];
  const key = `${scope}:${sha256(identifier)}`;
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSeconds * 1000);

  const count = await prisma.$transaction(async (tx) => {
    await tx.rateLimit.deleteMany({ where: { key, resetAt: { lte: now } } });
    const row = await tx.rateLimit.upsert({ where: { key }, create: { key, count: 1, resetAt }, update: { count: { increment: 1 } } });
    return row.count;
  });
  if (count > max) throw new AppError("RATE_LIMITED", "Trop de tentatives. Patientez quelques minutes avant de réessayer.");
}

export async function clearRateLimit(scope: keyof typeof LIMITS, identifier: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key: `${scope}:${sha256(identifier)}` } });
}
