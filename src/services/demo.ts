import { prisma } from "@/lib/prisma";

export async function countDemoData(): Promise<number> {
  const where = { isDemo: true };
  const counts = await Promise.all([
    prisma.booking.count({ where }),
    prisma.blockedDate.count({ where }),
    prisma.icalSource.count({ where }),
    prisma.maintenanceIssue.count({ where }),
  ]);
  return counts.reduce((a, b) => a + b, 0);
}

/**
 * Supprime les réservations, blocages, événements et incidents fictifs.
 * Les tarifs restent : les effacer fermerait tout le calendrier. Le bandeau public
 * « tarifs de démonstration » demeure tant que les propriétaires ne les ont pas validés.
 */
export async function clearDemoData(): Promise<void> {
  const where = { isDemo: true };
  await prisma.$transaction(async (tx) => {
    const guests = await tx.booking.findMany({ where, select: { guestId: true } });
    await tx.booking.deleteMany({ where });
    await tx.guest.deleteMany({ where: { id: { in: guests.map((g) => g.guestId) }, bookings: { none: {} } } });
    await tx.blockedDate.deleteMany({ where });
    await tx.icalSource.deleteMany({ where });
    await tx.maintenanceIssue.deleteMany({ where });
  });
}
