import { addDays, addMonths, today } from "@/lib/dates";
import { env } from "@/lib/env";
import { buildCalendar, type BusyPeriod } from "@/lib/ical/export";
import { prisma } from "@/lib/prisma";
import { hmac, randomToken, safeEqual, sha256 } from "@/lib/security/crypto";
import { logAudit } from "./audit";

const tokenFor = (nonce: string) => hmac(env.icalFeedSecret, nonce);
export const feedUrl = (nonce: string) => `${env.appUrl}/api/ical/${tokenFor(nonce)}.ics`;

export async function getOrCreateFeed() {
  return (
    (await prisma.icalFeed.findFirst({ where: { active: true }, orderBy: { createdAt: "asc" } })) ??
    prisma.icalFeed.create({ data: { name: "Export vers Airbnb", nonce: randomToken() } })
  );
}

/** Invalide l'ancienne adresse et en crée une nouvelle. */
export async function rotateFeed(userId: string) {
  const feed = await getOrCreateFeed();
  await prisma.icalFeed.update({ where: { id: feed.id }, data: { nonce: randomToken(), rotatedAt: new Date(), lastReadAt: null } });
  await logAudit({ action: "ical.feed_rotated", entity: "IcalFeed", entityId: feed.id, userId });
}

/** Contenu du calendrier exporté, ou null si le jeton est inconnu ou révoqué. */
export async function renderFeed(token: string): Promise<string | null> {
  const feeds = await prisma.icalFeed.findMany({ where: { active: true } });
  const feed = feeds.find((f) => safeEqual(tokenFor(f.nonce), token));
  if (!feed) return null;
  await prisma.icalFeed.update({ where: { id: feed.id }, data: { lastReadAt: new Date() } });

  // Deux ans au plus, en gardant le séjour en cours.
  const from = addDays(today(), -1);
  const until = addMonths(today(), 24);
  const [bookings, blocks, external] = await Promise.all([
    prisma.booking.findMany({ where: { status: "CONFIRMED", isDemo: false, departure: { gt: from }, arrival: { lt: until } } }),
    prisma.blockedDate.findMany({ where: { isDemo: false, endDate: { gt: from }, startDate: { lt: until } } }),
    // Les autres plateformes sont relayées, jamais celle qui lit ce flux.
    prisma.externalEvent.findMany({
      where: { isDemo: false, endDate: { gt: from }, startDate: { lt: until }, source: { active: true, platform: { not: feed.targetPlatform } } },
    }),
  ]);
  const uid = (kind: string, id: string) => `${sha256(`${kind}:${id}`).slice(0, 32)}@petit-paradis-du-der`;
  const periods: BusyPeriod[] = [
    ...bookings.map((b) => ({ uid: uid("booking", b.id), start: b.arrival, end: b.departure, updatedAt: b.updatedAt })),
    ...blocks.map((b) => ({ uid: uid("block", b.id), start: b.startDate, end: b.endDate, updatedAt: b.createdAt })),
    ...external.map((e) => ({ uid: uid("external", e.id), start: e.startDate, end: e.endDate, updatedAt: e.updatedAt })),
  ];
  return buildCalendar(periods.sort((a, b) => a.start.localeCompare(b.start)));
}
