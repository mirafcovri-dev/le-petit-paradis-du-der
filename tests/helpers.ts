import { randomUUID } from "node:crypto";
import { addDays, today } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import type { BookingRequest } from "@/lib/validation/booking";

export const day = (offset: number) => addDays(today(), offset);

/** Base vide avec un tarif unique de 100 € toute l'année. */
export async function resetDatabase() {
  await prisma.booking.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.occupiedNight.deleteMany();
  await prisma.blockedDate.deleteMany();
  await prisma.icalSource.deleteMany();
  await prisma.icalFeed.deleteMany();
  await prisma.seasonalRate.deleteMany();
  await prisma.cleaningTask.deleteMany();
  await prisma.rateLimit.deleteMany();
  await prisma.emailLog.deleteMany();
  await prisma.stripeEvent.deleteMany();
  await prisma.user.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.propertySettings.deleteMany();
  await prisma.propertySettings.create({
    data: { id: "default", cleaningFeeCents: 5000, touristTaxPerAdultCents: 100, depositPercent: 30, minNights: 2, ownerEmail: "proprio@example.com" },
  });
  await prisma.seasonalRate.create({
    data: { label: "Toute l'année", season: "MID", pricePerNightCents: 10_000, minNights: 1, startDate: "2026-01-01", endDate: "2026-12-31", recurring: true },
  });
}

export function request(from: number, to: number, overrides: Partial<BookingRequest> = {}): BookingRequest {
  const adults = overrides.adults ?? 2;
  const nights = to - from;
  return {
    arrival: day(from),
    departure: day(to),
    adults,
    children: 0,
    withCleaning: false,
    guest: { firstName: "Camille", lastName: "Test", email: "camille@example.com", phone: "0600000000" },
    message: "",
    acceptTerms: true,
    expectedTotalCents: nights * 10_000 + nights * adults * 100,
    idempotencyKey: randomUUID(),
    ...overrides,
  };
}

const compact = (date: string) => date.replaceAll("-", "");

export function ics(events: { uid: string; start: string; end: string; summary?: string }[]): string {
  const body = events.map(
    (e) =>
      `BEGIN:VEVENT\r\nDTSTAMP:20261201T000000Z\r\nUID:${e.uid}\r\nDTSTART;VALUE=DATE:${compact(e.start)}\r\nDTEND;VALUE=DATE:${compact(e.end)}\r\nSUMMARY:${e.summary ?? "Reserved"}\r\nEND:VEVENT\r\n`,
  );
  return `BEGIN:VCALENDAR\r\nPRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN\r\nCALSCALE:GREGORIAN\r\nVERSION:2.0\r\n${body.join("")}END:VCALENDAR\r\n`;
}
