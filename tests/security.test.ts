import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { decrypt, encrypt } from "@/lib/security/crypto";
import { assertSameOrigin } from "@/lib/security/request";
import { fetchCalendarText, isPublicAddress, parseCalendarUrl, resolvePublicAddress } from "@/lib/security/safe-fetch";
import { bookingRequestSchema } from "@/lib/validation/booking";
import { changePassword, createOwner, findSessionUser, login } from "@/services/accounts";
import { request, resetDatabase } from "./helpers";

describe("protection SSRF", () => {
  it("refuse protocoles, identifiants, ports et hôtes internes", () => {
    for (const url of [
      "file:///etc/passwd", "ftp://example.com/a.ics", "javascript:alert(1)", "https://user:pass@example.com/", "https://example.com:8080/",
      "http://localhost/a.ics", "http://127.0.0.1/", "http://2130706433/", "http://0x7f.1/", "http://169.254.169.254/latest", "http://10.0.0.5/",
      "http://192.168.1.1/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://[fd00::1]/", "http://serveur/", "http://nas.local/", "pas une url",
    ]) {
      expect(() => parseCalendarUrl(url), url).toThrow();
    }
    expect(parseCalendarUrl("webcal://www.airbnb.fr/calendar/ical/1.ics").protocol).toBe("https:");
  });

  it("classe les adresses IP", () => {
    for (const ip of ["100.64.0.1", "172.31.255.255", "224.0.0.1", "64:ff9b::7f00:1", "2002:7f00:1::", "fe80::1", "n'importe"]) expect(isPublicAddress(ip), ip).toBe(false);
    for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"]) expect(isPublicAddress(ip), ip).toBe(true);
  });

  it("refuse un nom public qui pointe vers une adresse privée", async () => {
    const url = new URL("https://piege.example.com/a.ics");
    const mixed = async () => [{ address: "93.184.216.34", family: 4 }, { address: "10.0.0.1", family: 4 }];
    await expect(resolvePublicAddress(url, mixed)).rejects.toThrow(/réseau privé/);
    await expect(fetchCalendarText(url.toString(), async () => [{ address: "127.0.0.1", family: 4 }])).rejects.toThrow(/réseau privé/);
  });
});

describe("comptes et sessions", () => {
  const credentials = { email: "proprio@example.com", password: "un mot de passe long", ip: "203.0.113.9" };
  beforeEach(async () => {
    await resetDatabase();
    await createOwner({ email: "Proprio@Example.com", name: "Proprio", password: credentials.password });
  });

  it("hache le mot de passe et ne stocke que l'empreinte de la session", async () => {
    const user = await prisma.user.findFirstOrThrow();
    expect(user.passwordHash).toMatch(/^scrypt\$131072\$/);
    const { token } = await login(credentials);
    expect((await prisma.session.findFirstOrThrow()).tokenHash).not.toBe(token);
    const current = await findSessionUser(token);
    expect(current).toMatchObject({ email: credentials.email });
    expect(current).not.toHaveProperty("passwordHash");
  });

  it("refuse jetons inconnus, absents ou expirés", async () => {
    const { token } = await login(credentials);
    expect(await findSessionUser(undefined)).toBeNull();
    expect(await findSessionUser("inconnu")).toBeNull();
    await prisma.session.updateMany({ data: { expiresAt: new Date(0) } });
    expect(await findSessionUser(token)).toBeNull();
  });

  it("donne la même réponse pour un compte inconnu et un mauvais mot de passe", async () => {
    const wrong = await login({ ...credentials, password: "mauvais" }).catch((e: Error) => e.message);
    const unknown = await login({ ...credentials, email: "x@example.com" }).catch((e: Error) => e.message);
    expect(wrong).toBe(unknown);
  });

  it("bloque la force brute, même en changeant d'adresse IP", async () => {
    for (let i = 0; i < 8; i++) {
      await expect(login({ ...credentials, password: "non", ip: `198.51.100.${i}` })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
    await expect(login({ ...credentials, ip: "198.51.100.99" })).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("refuse un mot de passe faible et ferme les autres sessions après un changement", async () => {
    await expect(createOwner({ email: "b@example.com", name: "B", password: "court" })).rejects.toThrow(/12 caractères/);
    await expect(createOwner({ email: "b@example.com", name: "B", password: "aaaaaaaaaaaaaa" })).rejects.toThrow(/trop simple/);
    const a = await login(credentials);
    const b = await login(credentials);
    const user = await prisma.user.findFirstOrThrow();
    await changePassword(user.id, credentials.password, "un autre mot de passe", a.token);
    expect(await findSessionUser(a.token)).not.toBeNull();
    expect(await findSessionUser(b.token)).toBeNull();
  });
});

describe("entrées", () => {
  it("chiffre de façon réversible et détecte l'altération", () => {
    const secret = encrypt("4821#");
    expect(secret).not.toContain("4821");
    expect(decrypt(secret)).toBe("4821#");
    const [version, iv, tag, data] = secret.split(".");
    expect(decrypt([version, iv, tag, data!.startsWith("A") ? `B${data!.slice(1)}` : `A${data!.slice(1)}`].join("."))).toBeNull();
  });

  it("refuse une origine étrangère ou absente", () => {
    const make = (origin?: string) => new Request("https://site.fr/api", { method: "POST", headers: { host: "site.fr", ...(origin ? { origin } : {}) } });
    expect(() => assertSameOrigin(make("https://site.fr"))).not.toThrow();
    for (const origin of ["https://pirate.fr", "null", undefined]) expect(() => assertSameOrigin(make(origin))).toThrow(/origine/);
  });

  it("valide strictement le formulaire de réservation", () => {
    const valid = request(10, 13);
    expect(bookingRequestSchema.safeParse(valid).success).toBe(true);
    for (const bad of [
      { acceptTerms: false }, { arrival: "2027-02-30" }, { adults: 1.5 }, { website: "spam" },
      { guest: { ...valid.guest, email: "nope" } }, { guest: { ...valid.guest, firstName: "<script>" } }, { guest: { ...valid.guest, phone: "abc" } },
    ]) {
      expect(bookingRequestSchema.safeParse({ ...valid, ...bad }).success, JSON.stringify(bad)).toBe(false);
    }
  });
});
