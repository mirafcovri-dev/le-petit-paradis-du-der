import ICAL from "ical.js";
import { beforeEach, describe, expect, it } from "vitest";
import { parseCalendar } from "@/lib/ical/parse";
import { prisma } from "@/lib/prisma";
import { createOwner } from "@/services/accounts";
import { createBlock } from "@/services/blocks";
import { changeBookingStatus, createBookingRequest } from "@/services/bookings";
import { feedUrl, getOrCreateFeed, renderFeed, rotateFeed } from "@/services/ical-feed";
import { findConflicts, saveAirbnbSource, syncSource } from "@/services/ical-sync";
import { day, ics, request, resetDatabase } from "./helpers";

const wrap = (body: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//x//FR\r\n${body}END:VCALENDAR\r\n`;
const newOwner = async () => (await createOwner({ email: "p@example.com", name: "P", password: "un mot de passe long" })).id;

describe("lecture iCal", () => {
  it("lit les événements Airbnb et distingue réservations et fermetures", () => {
    const events = parseCalendar(
      ics([
        { uid: "a@airbnb.com", start: "2027-07-01", end: "2027-07-08" },
        { uid: "b@airbnb.com", start: "2027-08-01", end: "2027-08-03", summary: "Airbnb (Not available)" },
      ]),
    );
    expect(events).toEqual([
      { key: "a@airbnb.com", kind: "RESERVATION", summary: "Reserved", start: "2027-07-01", end: "2027-07-08" },
      { key: "b@airbnb.com", kind: "UNAVAILABLE", summary: "Airbnb (Not available)", start: "2027-08-01", end: "2027-08-03" },
    ]);
  });

  it("convertit les heures UTC et les fuseaux vers le jour de Paris", () => {
    const [utc] = parseCalendar(wrap("BEGIN:VEVENT\r\nUID:u\r\nDTSTART:20270714T223000Z\r\nDTEND:20270716T080000Z\r\nEND:VEVENT\r\n"));
    expect(utc).toMatchObject({ start: "2027-07-15", end: "2027-07-16" });
    const [local] = parseCalendar(wrap("BEGIN:VEVENT\r\nUID:l\r\nDTSTART;TZID=Europe/Paris:20270714T160000\r\nDTEND;TZID=Europe/Paris:20270716T100000\r\nEND:VEVENT\r\n"));
    expect(local).toMatchObject({ start: "2027-07-14", end: "2027-07-16" });
  });

  it("gère l'absence de fin, les annulations, les récurrences et les exceptions", () => {
    const start = day(5).replaceAll("-", "");
    const skipped = day(12).replaceAll("-", "");
    const events = parseCalendar(
      wrap(
        `BEGIN:VEVENT\r\nUID:r\r\nDTSTART;VALUE=DATE:${start}\r\nRRULE:FREQ=WEEKLY;COUNT=3\r\nEXDATE;VALUE=DATE:${skipped}\r\nEND:VEVENT\r\n` +
          "BEGIN:VEVENT\r\nUID:c\r\nDTSTART;VALUE=DATE:20270101\r\nSTATUS:CANCELLED\r\nEND:VEVENT\r\n",
      ),
    );
    expect(events.map((e) => [e.start, e.end])).toEqual([
      [day(5), day(6)],
      [day(19), day(20)],
    ]);
  });

  it("refuse un contenu qui n'est pas un calendrier", () => {
    for (const bad of ["<html>", "", "BEGIN:VCALENDAR\r\nBEGIN:VEVENT"]) expect(() => parseCalendar(bad)).toThrow(/illisible/);
  });
});

describe("synchronisation Airbnb", () => {
  let sourceId: string;
  let userId: string;
  const sync = (text: string) => syncSource(sourceId, "manuel", async () => text);
  beforeEach(async () => {
    await resetDatabase();
    userId = await newOwner();
    sourceId = (await saveAirbnbSource("https://www.airbnb.fr/calendar/ical/123.ics?s=secret")).id;
  });

  it("chiffre l'adresse privée du calendrier", async () => {
    const source = await prisma.icalSource.findUniqueOrThrow({ where: { id: sourceId } });
    expect(source.urlEncrypted).not.toContain("airbnb");
  });

  it("ajoute, modifie puis supprime les événements", async () => {
    const first = await sync(ics([{ uid: "a", start: day(10), end: day(12) }, { uid: "b", start: day(20), end: day(22) }]));
    expect(first).toMatchObject({ status: "SUCCESS", created: 2, updated: 0, removed: 0 });
    const changed = ics([{ uid: "a", start: day(10), end: day(14) }]);
    expect(await sync(changed)).toMatchObject({ created: 0, updated: 1, removed: 1 });
    expect(await sync(changed)).toMatchObject({ created: 0, updated: 0, removed: 0, message: "Aucun changement." });
    expect(await prisma.externalEvent.findMany()).toMatchObject([{ startDate: day(10), endDate: day(14) }]);
    expect(await prisma.syncLog.count()).toBe(3);
  });

  it("conserve les dates en cas d'erreur et n'annonce pas de succès", async () => {
    await sync(ics([{ uid: "a", start: day(10), end: day(12) }]));
    const failed = await syncSource(sourceId, "automatique", async () => {
      throw new Error("réseau https://secret");
    });
    expect(failed.status).toBe("ERROR");
    expect(failed.message).not.toContain("secret");
    expect(await prisma.externalEvent.count()).toBe(1);
    const source = await prisma.icalSource.findUniqueOrThrow({ where: { id: sourceId } });
    expect(source.lastStatus).toBe("ERROR");
    expect(source.lastSuccessAt!.getTime()).toBeLessThan(source.lastSyncAt!.getTime());
    expect(source.syncStartedAt).toBeNull();
  });

  it("attend une seconde lecture avant d'effacer un calendrier devenu vide", async () => {
    await sync(ics([{ uid: "a", start: day(10), end: day(12) }]));
    expect((await sync(ics([]))).status).toBe("WARNING");
    expect(await prisma.externalEvent.count()).toBe(1);
    expect(await sync(ics([]))).toMatchObject({ status: "SUCCESS", removed: 1 });
  });

  it("signale une double réservation mais ignore le renvoi de nos propres dates", async () => {
    const { booking } = await createBookingRequest(request(10, 13));
    await changeBookingStatus(booking.id, "CONFIRMED", { userId });
    expect((await sync(ics([{ uid: "echo", start: day(10), end: day(13), summary: "Airbnb (Not available)" }]))).conflicts).toBe(0);
    const result = await sync(ics([{ uid: "vrai", start: day(12), end: day(15) }]));
    expect(result).toMatchObject({ status: "WARNING", conflicts: 1 });
    expect(await findConflicts()).toHaveLength(1);
    expect(await prisma.emailLog.count({ where: { subject: { contains: "double réservation" } } })).toBe(1);
  });
});

describe("export vers Airbnb", () => {
  let userId: string;
  beforeEach(async () => {
    await resetDatabase();
    userId = await newOwner();
  });
  const tokenOf = (nonce: string) => feedUrl(nonce).split("/").at(-1)!.replace(".ics", "");

  it("exporte séjours confirmés et blocages, sans donnée personnelle", async () => {
    const { booking } = await createBookingRequest(request(10, 13));
    await createBookingRequest(request(40, 43));
    await changeBookingStatus(booking.id, "CONFIRMED", { userId });
    await createBlock({ startDate: day(20), endDate: day(22), reason: "Travaux privés" }, userId);
    await prisma.icalSource.create({ data: { name: "Airbnb", events: { create: { externalKey: "x", startDate: day(60), endDate: day(62) } } } });

    const text = (await renderFeed(tokenOf((await getOrCreateFeed()).nonce)))!;
    expect(parseCalendar(text).map((e) => [e.start, e.end])).toEqual([
      [day(10), day(13)],
      [day(20), day(22)],
    ]);
    expect(text).not.toMatch(/Camille|Travaux|PPD-|@example/);
    expect(text.replaceAll("\r\n", "")).not.toContain("\n");
    for (const event of new ICAL.Component(ICAL.parse(text) as never).getAllSubcomponents("vevent")) {
      for (const name of ["uid", "dtstamp", "dtstart", "dtend"]) expect(event.hasProperty(name)).toBe(true);
    }
  });

  it("révoque l'ancienne adresse", async () => {
    const before = tokenOf((await getOrCreateFeed()).nonce);
    await rotateFeed(userId);
    expect(await renderFeed(before)).toBeNull();
    expect(await renderFeed(tokenOf((await getOrCreateFeed()).nonce))).toContain("VCALENDAR");
    expect(await renderFeed("")).toBeNull();
  });
});
