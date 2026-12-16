import { globSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as bookings from "@/app/admin/actions/bookings";
import * as logistics from "@/app/admin/actions/logistics";
import * as settings from "@/app/admin/actions/settings";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { prisma } from "@/lib/prisma";
import { createOwner, login } from "@/services/accounts";
import { createBookingRequest } from "@/services/bookings";
import { day, request, resetDatabase } from "./helpers";

const jar = vi.hoisted(() => ({ token: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (jar.token && name === SESSION_COOKIE ? { name, value: jar.token } : undefined) }),
  headers: async () => new Headers(),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
type Action = (...args: never[]) => Promise<unknown>;
const ACTIONS = Object.entries({ ...bookings, ...logistics, ...settings }) as [string, Action][];

beforeEach(async () => {
  jar.token = undefined;
  await resetDatabase();
});

describe("permissions de l'administration", () => {
  it.each(ACTIONS)("refuse l'action %s sans session, puis avec un jeton forgé", async (_name, action) => {
    for (const token of [undefined, "jeton-forge"]) {
      jar.token = token;
      await expect(action(null as never, form({ id: "x" }) as never)).rejects.toMatchObject({ digest: expect.stringContaining("/admin/login") });
    }
  });

  it("vérifie la session dans chaque page de l'espace", () => {
    const pages = globSync("src/app/admin/(espace)/**/{page,layout}.tsx");
    expect(pages.length).toBeGreaterThan(9);
    for (const page of pages) {
      const source = readFileSync(page, "utf8");
      // La page d'index ne fait que rediriger vers le tableau de bord.
      expect(/await requireAdmin\(\)|^\s*redirect\("\/admin\/dashboard"\)/m.test(source), page).toBe(true);
    }
  });
});

describe("parcours propriétaire", () => {
  beforeEach(async () => {
    await createOwner({ name: "Propriétaire", email: "proprio@example.com", password: "une phrase assez longue" });
    jar.token = (await login({ email: "proprio@example.com", password: "une phrase assez longue", ip: "192.0.2.1" })).token;
  });

  it("confirme une demande, note l'acompte et n'annonce pas d'e-mail non envoyé", async () => {
    const { booking } = await createBookingRequest(request(10, 12));
    const result = await bookings.confirmBooking(null, form({ id: booking.id }));
    expect(result).toMatchObject({ ok: true, message: expect.stringContaining("Aucun e-mail n'est parti") });
    expect(await bookings.markDepositReceived(null, form({ id: booking.id, received: "true" }))).toMatchObject({ ok: true });
    expect(await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).toMatchObject({ status: "CONFIRMED", paymentStatus: "DEPOSIT_PAID" });
  });

  it("refuse une saisie invalide avec un message clair, sans rien enregistrer", async () => {
    const rate = { id: "", label: "Été", season: "HIGH", price: "gratuit", minNights: "2", startDate: "2027-07-01", endDate: "2027-08-31" };
    expect(await settings.saveRateAction(null, form(rate))).toMatchObject({ ok: false, message: expect.stringContaining("montant") });
    expect(await prisma.seasonalRate.count()).toBe(1);
  });

  it("ne publie les horaires qu'après leur enregistrement, et garde les infos pratiques facultatives", async () => {
    const read = () => prisma.propertySettings.findUniqueOrThrow({ where: { id: "default" } });
    expect((await read()).stayTimesConfirmed).toBe(false);
    const rules = { checkInTime: "15:00", checkOutTime: "11:00", maxGuests: "6", holdHours: "48", bookingHorizonMonths: "18", retentionMonths: "36" };
    expect(await settings.saveStayRules(null, form(rules))).toMatchObject({ ok: true });
    expect(await settings.savePracticalInfo(null, form({ nearbyShops: "Une boulangerie", parkingInfo: "" }))).toMatchObject({ ok: true });
    expect(await read()).toMatchObject({ stayTimesConfirmed: true, checkInTime: "15:00", nearbyShops: "Une boulangerie", parkingInfo: null });
  });

  it("chiffre les codes d'accès au logement", async () => {
    await settings.saveWelcome(null, form({ wifiName: "Wifi", wifiPassword: "motdepasse-wifi", keyBoxCode: "4821", welcomeVisibleDaysBefore: "3", welcomeAddress: "", welcomeArrival: "", welcomeRules: "", welcomeDeparture: "", welcomeContacts: "" }));
    const saved = await prisma.propertySettings.findUniqueOrThrow({ where: { id: "default" } });
    expect(saved.keyBoxCodeEncrypted).toBeTruthy();
    expect(JSON.stringify(saved)).not.toMatch(/motdepasse-wifi|4821/);
  });

  it("bloque puis libère des dates", async () => {
    expect(await bookings.addBlock(null, form({ startDate: day(5), endDate: day(8), reason: "Famille" }))).toMatchObject({ ok: true });
    const block = await prisma.blockedDate.findFirstOrThrow();
    expect(await prisma.occupiedNight.count()).toBe(3);
    await bookings.removeBlock(null, form({ id: block.id }));
    expect(await prisma.occupiedNight.count()).toBe(0);
  });
});
