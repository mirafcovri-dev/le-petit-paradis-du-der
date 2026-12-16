import { beforeEach, describe, expect, it } from "vitest";
import { canArrive, canDepart } from "@/lib/availability/selection";
import { prisma } from "@/lib/prisma";
import { createOwner } from "@/services/accounts";
import { getPublicCalendar } from "@/services/availability";
import { createBlock, deleteBlock } from "@/services/blocks";
import { changeBookingStatus, createBookingRequest, createManualBooking, expireStaleBookings, quoteStay } from "@/services/bookings";
import { findBookingByToken, guestToken } from "@/services/guest-access";
import { anonymizeOldGuests } from "@/services/maintenance";
import { day, request, resetDatabase } from "./helpers";

let userId: string;
beforeEach(async () => {
  await resetDatabase();
  userId = (await createOwner({ email: "proprio@example.com", name: "Proprio", password: "un mot de passe long" })).id;
});

const external = (from: number, to: number) =>
  prisma.icalSource.create({ data: { name: "Airbnb", events: { create: { externalKey: `e${from}`, startDate: day(from), endDate: day(to) } } } });

describe("demande de réservation", () => {
  it("crée une demande en attente avec un prix figé et un verrou temporaire", async () => {
    const { booking, emailSent } = await createBookingRequest(request(10, 13));
    expect(booking.status).toBe("PENDING");
    expect(booking.holdExpiresAt!.getTime()).toBeGreaterThan(Date.now());
    expect(booking.price).toMatchObject({ totalCents: 30_600, depositCents: 9180, balanceCents: 21_420, isDemoPricing: true });
    expect(await prisma.occupiedNight.count()).toBe(3);
    // Sans SMTP, le site ne prétend pas avoir envoyé d'e-mail.
    expect(emailSent).toBe(false);
    expect((await prisma.emailLog.findMany()).map((e) => e.status)).toEqual(["NOT_SENT", "NOT_SENT"]);
  });

  it("n'accepte qu'une seule demande parmi dix envoyées en même temps", async () => {
    const results = await Promise.allSettled(Array.from({ length: 10 }, () => createBookingRequest(request(10, 13))));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results) if (r.status === "rejected") expect(r.reason).toMatchObject({ code: "UNAVAILABLE" });
    expect(await prisma.booking.count()).toBe(1);
  });

  it("interdit deux réservations d'une même nuit directement en base", async () => {
    await prisma.occupiedNight.create({ data: { night: day(5) } });
    await expect(prisma.occupiedNight.create({ data: { night: day(5) } })).rejects.toMatchObject({ code: "P2002" });
  });

  it("renvoie la même demande en cas de double clic", async () => {
    const same = request(10, 13);
    const [a, b] = await Promise.all([createBookingRequest(same), createBookingRequest(same)]);
    expect(a.booking.id).toBe(b.booking.id);
  });

  it("permet d'enchaîner départ et arrivée le même jour, mais pas de chevaucher", async () => {
    await createBookingRequest(request(10, 13));
    await createBookingRequest(request(13, 15));
    await expect(createBookingRequest(request(12, 14))).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  it("refuse un montant manipulé par le navigateur", async () => {
    await expect(createBookingRequest(request(10, 13, { expectedTotalCents: 100 }))).rejects.toMatchObject({ code: "PRICE_CHANGED" });
    expect(await prisma.booking.count()).toBe(0);
  });

  it("refuse le passé, la capacité dépassée et les dates trop lointaines", async () => {
    await expect(createBookingRequest(request(-2, 2))).rejects.toThrow(/passée/);
    await expect(createBookingRequest(request(10, 13, { adults: 5, children: 2 }))).rejects.toThrow(/6 personnes/);
    await expect(createBookingRequest(request(900, 903))).rejects.toThrow(/pas encore ouverte/);
  });

  it("respecte les dates Airbnb et les blocages", async () => {
    await external(20, 23);
    const block = await createBlock({ startDate: day(30), endDate: day(32) }, userId);
    await expect(quoteStay(request(21, 24))).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await expect(createBookingRequest(request(29, 31))).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await deleteBlock(block.id, userId);
    await expect(createBookingRequest(request(29, 31))).resolves.toBeTruthy();
  });
});

describe("statuts", () => {
  it("libère les nuits après un refus, une annulation ou une expiration", async () => {
    for (const end of ["REFUSED", "CANCELLED"] as const) {
      const { booking } = await createBookingRequest(request(10, 13));
      await changeBookingStatus(booking.id, end, { userId });
      expect(await prisma.occupiedNight.count()).toBe(0);
    }
    const { booking } = await createBookingRequest(request(10, 13));
    await prisma.booking.update({ where: { id: booking.id }, data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    expect(await expireStaleBookings()).toBe(1);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe("EXPIRED");
    expect(await prisma.occupiedNight.count()).toBe(0);
    await expect(changeBookingStatus(booking.id, "CONFIRMED", { userId })).rejects.toThrow(/expiré/);
  });

  it("confirme, prépare la logistique et journalise", async () => {
    await prisma.cleaningTask.create({ data: { label: "Vérification finale" } });
    const { booking } = await createBookingRequest(request(10, 13));
    await changeBookingStatus(booking.id, "CONFIRMED", { userId });
    const logistics = await prisma.stayLogistics.findUniqueOrThrow({ where: { bookingId: booking.id }, include: { tasks: true } });
    expect(logistics.tasks.map((t) => t.label)).toEqual(["Vérification finale"]);
    expect(await prisma.auditLog.count({ where: { action: "booking.confirmed", userId } })).toBe(1);
    await expect(changeBookingStatus(booking.id, "REFUSED", { userId })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("refuse de confirmer si Airbnb a pris les dates entre-temps", async () => {
    const { booking } = await createBookingRequest(request(10, 13));
    await external(11, 12);
    await expect(changeBookingStatus(booking.id, "CONFIRMED", { userId })).rejects.toThrow(/Airbnb/);
  });

  it("accepte une réservation manuelle avec un montant convenu", async () => {
    const guest = { firstName: "Dominique", lastName: "Habitué", email: "", phone: "" };
    const booking = await createManualBooking(
      { arrival: day(10), departure: day(11), adults: 2, children: 0, withCleaning: false, guest, accommodationCents: 4500, internalNotes: "" },
      userId,
    );
    expect(booking).toMatchObject({ status: "CONFIRMED", origin: "MANUAL", price: { accommodationCents: 4500, totalCents: 4700 } });
    await expect(createBookingRequest(request(9, 12))).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  it("refuse un blocage sur une réservation", async () => {
    await createBookingRequest(request(10, 13));
    await expect(createBlock({ startDate: day(12), endDate: day(15) }, userId)).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await prisma.blockedDate.count()).toBe(0);
  });
});

describe("calendrier public", () => {
  it("montre les nuits prises sans en révéler la raison et guide la sélection", async () => {
    await createBookingRequest(request(10, 13));
    await external(20, 22);
    const calendar = await getPublicCalendar();
    const taken = new Set(calendar.unavailable);
    expect(calendar.unavailable).toEqual([10, 11, 12, 20, 21].map(day));
    expect(JSON.stringify(calendar)).not.toMatch(/Camille|Airbnb/);
    expect(canArrive(calendar, taken, day(13))).toBe(true);
    expect(canArrive(calendar, taken, day(9))).toBe(false); // une seule nuit libre, minimum deux
    expect(canDepart(calendar, taken, day(8), day(10))).toBe(true);
    expect(canDepart(calendar, taken, day(8), day(11))).toBe(false);
  });
  it("ferme les nuits sans tarif", async () => {
    await prisma.seasonalRate.deleteMany();
    expect((await getPublicCalendar()).unavailable).toContain(day(3));
  });
});

describe("données des voyageurs", () => {
  it("n'ouvre l'espace séjour qu'avec le lien signé", async () => {
    const { booking } = await createBookingRequest(request(10, 13));
    expect((await findBookingByToken(guestToken(booking)))?.id).toBe(booking.id);
    for (const bad of [booking.reference, `${booking.reference}.x`, `${booking.reference}.`, "PPD-XXXXXX.abc"]) expect(await findBookingByToken(bad)).toBeNull();
  });
  it("anonymise les voyageurs après la durée de conservation", async () => {
    const { booking } = await createBookingRequest(request(10, 13));
    expect(await anonymizeOldGuests()).toBe(0);
    await prisma.booking.update({ where: { id: booking.id }, data: { arrival: "2020-01-01", departure: "2020-01-04" } });
    expect(await anonymizeOldGuests()).toBe(1);
    expect(await prisma.guest.findFirst()).toMatchObject({ email: "", phone: "", lastName: "anonymisé" });
    expect(await prisma.emailLog.count({ where: { bookingId: booking.id } })).toBe(0);
  });
});
