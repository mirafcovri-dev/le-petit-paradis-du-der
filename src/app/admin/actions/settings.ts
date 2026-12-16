"use server";

import { runAdmin, type ActionState } from "@/lib/admin-action";
import { readSessionToken } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/security/crypto";
import * as schema from "@/lib/validation/admin";
import { parseOrThrow } from "@/lib/validation/common";
import type { Prisma } from "@/generated/prisma/client";
import { changePassword } from "@/services/accounts";
import { logAudit } from "@/services/audit";
import { clearDemoData } from "@/services/demo";
import { rotateFeed } from "@/services/ical-feed";
import { removeSource, saveAirbnbSource, syncSource } from "@/services/ical-sync";
import { deleteRate, saveRate } from "@/services/rates";
import { getSettings } from "@/services/settings";

const read = (form: FormData) => Object.fromEntries(form);

async function updateSettings(data: Prisma.PropertySettingsUpdateInput, userId: string) {
  await getSettings();
  await prisma.propertySettings.update({ where: { id: "default" }, data });
  // Les noms des champs suffisent : les valeurs peuvent être sensibles.
  await logAudit({ action: "settings.updated", entity: "PropertySettings", userId, details: { fields: Object.keys(data) } });
}

// ── Tarifs ──
export async function saveRateAction(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { id, price, ...rate } = parseOrThrow(schema.rateSchema, read(form));
    await saveRate(id || null, { ...rate, pricePerNightCents: price }, user.id);
    return id ? "Période mise à jour." : "Période ajoutée.";
  });
}
export async function deleteRateAction(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await deleteRate(parseOrThrow(schema.idSchema, read(form)).id, user.id);
    return "Période supprimée. Les nuits sans tarif ne sont plus réservables.";
  });
}
export async function saveFees(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { cleaningFee, touristTax, ...rest } = parseOrThrow(schema.feesSchema, read(form));
    await updateSettings({ ...rest, cleaningFeeCents: cleaningFee, touristTaxPerAdultCents: touristTax }, user.id);
    return "Frais et conditions enregistrés.";
  });
}
export async function setPricingValidated(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const validated = form.get("validated") === "true";
    await updateSettings({ demoPricing: !validated }, user.id);
    return validated ? "Vos tarifs sont publiés comme tarifs officiels." : "Les tarifs sont de nouveau signalés comme fictifs.";
  });
}

// ── Synchronisation ──
export async function saveAirbnbUrl(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const source = await saveAirbnbSource(parseOrThrow(schema.icalUrlSchema, read(form)).url, user.id);
    const result = await syncSource(source.id, "manuel");
    if (result.status === "ERROR") throw new AppError("EXTERNAL", `Adresse enregistrée, mais la première lecture a échoué. ${result.message}`);
    return `Calendrier Airbnb connecté. ${result.message}`;
  });
}
export async function syncNow(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    const result = await syncSource(parseOrThrow(schema.idSchema, read(form)).id, "manuel");
    if (result.status === "ERROR") throw new AppError("EXTERNAL", `La synchronisation a échoué. ${result.message}`);
    return `Synchronisation terminée. ${result.message}`;
  });
}
export async function disconnectSource(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await removeSource(parseOrThrow(schema.idSchema, read(form)).id, user.id);
    return "Calendrier déconnecté, ses dates ne bloquent plus le site.";
  });
}
export async function saveSyncInterval(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await updateSettings(parseOrThrow(schema.syncIntervalSchema, read(form)), user.id);
    return "Fréquence enregistrée.";
  });
}
export async function renewFeed() {
  return runAdmin(async (user) => {
    await rotateFeed(user.id);
    return "Nouvelle adresse créée. L'ancienne ne fonctionne plus : remplacez-la dans Airbnb.";
  });
}

// ── Paramètres ──
export async function saveContact(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await updateSettings(parseOrThrow(schema.contactSettingsSchema, read(form)), user.id);
    return "Coordonnées enregistrées.";
  });
}
export async function saveStayRules(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await updateSettings({ ...parseOrThrow(schema.staySettingsSchema, read(form)), stayTimesConfirmed: true }, user.id);
    return "Règles du séjour enregistrées.";
  });
}
export async function savePracticalInfo(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await updateSettings(parseOrThrow(schema.practicalSettingsSchema, read(form)), user.id);
    return "Infos pratiques enregistrées.";
  });
}
export async function saveLegal(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await updateSettings(parseOrThrow(schema.legalSettingsSchema, read(form)), user.id);
    return "Mentions légales enregistrées.";
  });
}
export async function saveWelcome(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { wifiPassword, keyBoxCode, ...rest } = parseOrThrow(schema.welcomeSettingsSchema, read(form));
    await updateSettings({ ...rest, wifiPasswordEncrypted: wifiPassword ? encrypt(wifiPassword) : null, keyBoxCodeEncrypted: keyBoxCode ? encrypt(keyBoxCode) : null }, user.id);
    return "Fiche d'accueil enregistrée.";
  });
}
export async function updatePassword(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { current, next } = parseOrThrow(schema.passwordSchema, read(form));
    await changePassword(user.id, current, next, await readSessionToken());
    return "Mot de passe modifié. Les autres appareils ont été déconnectés.";
  });
}
export async function deleteDemo() {
  return runAdmin(async (user) => {
    await clearDemoData();
    await logAudit({ action: "demo.cleared", entity: "PropertySettings", userId: user.id });
    return "Données de démonstration supprimées.";
  });
}
export async function markMessageRead(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    await prisma.contactMessage.update({ where: { id: parseOrThrow(schema.idSchema, read(form)).id }, data: { readAt: new Date() } });
    return "Message classé.";
  });
}
