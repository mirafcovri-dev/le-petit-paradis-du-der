import { addDays, today } from "@/lib/dates";
import { decrypt } from "@/lib/security/crypto";
import { getSettings } from "./settings";

/** Fiche d'accueil complète, codes déchiffrés. Réservée aux propriétaires et au voyageur autorisé. */
export async function getWelcomeSheet() {
  const s = await getSettings();
  return {
    address: s.welcomeAddress,
    arrival: s.welcomeArrival,
    rules: s.welcomeRules,
    departure: s.welcomeDeparture,
    contacts: s.welcomeContacts,
    checkInTime: s.checkInTime,
    checkOutTime: s.checkOutTime,
    wifiName: s.wifiName,
    wifiPassword: decrypt(s.wifiPasswordEncrypted),
    keyBoxCode: decrypt(s.keyBoxCodeEncrypted),
  };
}
export type WelcomeSheet = Awaited<ReturnType<typeof getWelcomeSheet>>;

/** Visible seulement si le séjour est confirmé, de quelques jours avant l'arrivée jusqu'au départ. */
export async function welcomeAccess(booking: { status: string; arrival: string; departure: string }) {
  const { welcomeVisibleDaysBefore } = await getSettings();
  const opensOn = addDays(booking.arrival, -welcomeVisibleDaysBefore);
  const open = booking.status === "CONFIRMED" && opensOn <= today() && today() <= booking.departure;
  return { opensOn, sheet: open ? await getWelcomeSheet() : null };
}
