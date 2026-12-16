import type { IcalSource, SyncStatus } from "@/generated/prisma/client";
import { overlaps, today } from "@/lib/dates";
import { AppError, toPublicError } from "@/lib/errors";
import { parseCalendar, type CalendarEvent } from "@/lib/ical/parse";
import { prisma } from "@/lib/prisma";
import { decrypt, encrypt } from "@/lib/security/crypto";
import { fetchCalendarText, parseCalendarUrl } from "@/lib/security/safe-fetch";
import { logAudit } from "./audit";
import { notifyConflicts } from "./notifications";
import { getSettings } from "./settings";

const STALE_LOCK_MS = 5 * 60_000;
const LOGS_KEPT = 200;

export type SyncTrigger = "manuel" | "automatique";

/**
 * Doubles réservations : une vraie réservation externe chevauche une réservation directe.
 * Les dates « Not available » d'Airbnb sont exclues, car Airbnb nous renvoie ainsi
 * les indisponibilités qu'il a lui-même importées de notre calendrier.
 */
export async function findConflicts() {
  const [bookings, events] = await Promise.all([
    prisma.booking.findMany({ where: { status: { in: ["PENDING", "CONFIRMED"] }, departure: { gt: today() } }, include: { guest: true } }),
    prisma.externalEvent.findMany({ where: { kind: "RESERVATION", endDate: { gt: today() }, source: { active: true } }, include: { source: true } }),
  ]);
  return bookings.flatMap((booking) =>
    events
      .filter((e) => overlaps({ start: booking.arrival, end: booking.departure }, { start: e.startDate, end: e.endDate }))
      .map((event) => ({ booking, event })),
  );
}

async function applyEvents(source: IcalSource, events: CalendarEvent[]) {
  const now = today();
  const incoming = new Map(events.filter((e) => e.end > now).map((e) => [e.key, e]));
  return prisma.$transaction(async (tx) => {
    const existing = await tx.externalEvent.findMany({ where: { sourceId: source.id, endDate: { gt: now } } });
    const result = { created: 0, updated: 0, removed: 0 };

    const gone = existing.filter((e) => !incoming.has(e.externalKey)).map((e) => e.id);
    if (gone.length) result.removed = (await tx.externalEvent.deleteMany({ where: { id: { in: gone } } })).count;

    const known = new Map(existing.map((e) => [e.externalKey, e]));
    for (const event of incoming.values()) {
      const data = { kind: event.kind, summary: event.summary, startDate: event.start, endDate: event.end };
      const current = known.get(event.key);
      if (current && current.startDate === event.start && current.endDate === event.end && current.kind === event.kind && current.summary === event.summary) continue;
      await tx.externalEvent.upsert({
        where: { sourceId_externalKey: { sourceId: source.id, externalKey: event.key } },
        create: { sourceId: source.id, externalKey: event.key, ...data },
        update: data,
      });
      if (current) result.updated += 1;
      else result.created += 1;
    }
    return { ...result, hadEvents: existing.length > 0 };
  });
}

export interface SyncResult {
  status: SyncStatus;
  message: string;
  created: number;
  updated: number;
  removed: number;
  conflicts: number;
}

/** Lit un calendrier externe et met à jour les indisponibilités. En cas d'erreur, rien n'est effacé. */
export async function syncSource(sourceId: string, trigger: SyncTrigger, load: (url: string) => Promise<string> = fetchCalendarText): Promise<SyncResult> {
  const source = await prisma.icalSource.findUnique({ where: { id: sourceId } });
  if (!source) throw new AppError("NOT_FOUND", "Ce calendrier n'existe pas.");
  if (!source.urlEncrypted) throw new AppError("VALIDATION", "Renseignez d'abord l'adresse du calendrier Airbnb.");

  const startedAt = new Date();
  const lock = await prisma.icalSource.updateMany({
    where: { id: sourceId, OR: [{ syncStartedAt: null }, { syncStartedAt: { lt: new Date(startedAt.getTime() - STALE_LOCK_MS) } }] },
    data: { syncStartedAt: startedAt },
  });
  if (lock.count === 0) throw new AppError("CONFLICT", "Une synchronisation est déjà en cours.");

  const result: SyncResult = { status: "SUCCESS", message: "", created: 0, updated: 0, removed: 0, conflicts: 0 };
  let emptyReads = 0;
  try {
    const url = decrypt(source.urlEncrypted);
    if (!url) throw new AppError("CONFIG", "L'adresse enregistrée est illisible : saisissez-la de nouveau.");
    const events = parseCalendar(await load(url));

    const upcoming = await prisma.externalEvent.count({ where: { sourceId, endDate: { gt: today() } } });
    emptyReads = events.length === 0 && upcoming > 0 ? source.emptyReads + 1 : 0;
    if (emptyReads === 1) {
      // Un calendrier soudain vide peut être un incident : on attend une seconde lecture.
      result.status = "WARNING";
      result.message = "Le calendrier reçu est vide. Par prudence, les dates connues sont conservées jusqu'à la prochaine lecture.";
    } else {
      const { created, updated, removed } = await applyEvents(source, events);
      emptyReads = 0;
      Object.assign(result, { created, updated, removed });
      result.message = created + updated + removed === 0 ? "Aucun changement." : `${created} ajout(s), ${updated} modification(s), ${removed} suppression(s).`;
    }
    const conflicts = await findConflicts();
    result.conflicts = conflicts.length;
    if (conflicts.length > 0) {
      result.status = "WARNING";
      result.message += ` Attention : ${conflicts.length} double réservation à vérifier.`;
      if (result.created + result.updated > 0) await notifyConflicts(conflicts);
    }
  } catch (error) {
    result.status = "ERROR";
    result.message = toPublicError(error).message;
  } finally {
    const finishedAt = new Date();
    await prisma.icalSource.update({
      where: { id: sourceId },
      data: {
        syncStartedAt: null,
        lastSyncAt: finishedAt,
        lastStatus: result.status,
        lastMessage: result.message,
        ...(result.status === "ERROR" ? {} : { lastSuccessAt: finishedAt, emptyReads }),
      },
    });
    const { status, message, created, updated, removed, conflicts } = result;
    await prisma.syncLog.create({
      data: { sourceId, trigger, status, message, created, updated, removed, conflicts, durationMs: finishedAt.getTime() - startedAt.getTime() },
    });
    const old = await prisma.syncLog.findMany({ where: { sourceId }, orderBy: { createdAt: "desc" }, skip: LOGS_KEPT, select: { id: true } });
    if (old.length) await prisma.syncLog.deleteMany({ where: { id: { in: old.map((l) => l.id) } } });
  }
  return result;
}

/** Synchronise les calendriers dont l'intervalle est écoulé. Appelé par le planificateur. */
export async function syncDueSources(force = false) {
  const { syncIntervalMinutes } = await getSettings();
  const due = new Date(Date.now() - syncIntervalMinutes * 60_000);
  const sources = await prisma.icalSource.findMany({
    where: { active: true, urlEncrypted: { not: null }, ...(force ? {} : { OR: [{ lastSyncAt: null }, { lastSyncAt: { lte: due } }] }) },
  });
  const results: ({ source: string } & Partial<SyncResult>)[] = [];
  for (const source of sources) {
    try {
      results.push({ source: source.name, ...(await syncSource(source.id, "automatique")) });
    } catch (error) {
      results.push({ source: source.name, status: "ERROR", message: toPublicError(error).message });
    }
  }
  return results;
}

/** Enregistre l'adresse privée du calendrier Airbnb (créée au besoin). */
export async function saveAirbnbSource(url: string, userId?: string) {
  const urlEncrypted = encrypt(parseCalendarUrl(url).toString());
  const existing = await prisma.icalSource.findFirst({ where: { platform: "AIRBNB", isDemo: false } });
  const source = existing
    ? await prisma.icalSource.update({ where: { id: existing.id }, data: { urlEncrypted, active: true, emptyReads: 0 } })
    : await prisma.icalSource.create({ data: { name: "Airbnb", platform: "AIRBNB", urlEncrypted } });
  await logAudit({ action: "ical.source_saved", entity: "IcalSource", entityId: source.id, userId });
  return source;
}

export async function removeSource(id: string, userId: string) {
  const { count } = await prisma.icalSource.deleteMany({ where: { id } });
  if (count === 0) throw new AppError("NOT_FOUND", "Ce calendrier n'existe plus.");
  await logAudit({ action: "ical.source_removed", entity: "IcalSource", entityId: id, userId });
}
