import { z } from "zod";
import { checkbox, email, euros, integer, isoDate, phone, text, time } from "./common";

const optional = <T extends z.ZodType>(schema: T) => z.union([z.literal("").transform(() => null), schema]);
const id = z.string().min(1).max(60);

export const idSchema = z.object({ id });
export const reasonSchema = z.object({ id, reason: text(500) });
export const notesSchema = z.object({ id, notes: text(2000) });

export const rateSchema = z.object({
  id: z.string().max(60).default(""),
  label: z.string().trim().min(1, "Donnez un nom à cette période.").max(60),
  season: z.enum(["LOW", "MID", "HIGH"]),
  price: euros.refine((c) => c > 0, "Le prix par nuit doit être supérieur à zéro."),
  minNights: integer(1, 30),
  startDate: isoDate,
  endDate: isoDate,
  recurring: checkbox,
});

export const feesSchema = z.object({
  cleaningFee: euros,
  cleaningMandatory: checkbox,
  touristTax: euros,
  depositPercent: integer(0, 100),
  minNights: integer(1, 30),
});

export const blockSchema = z.object({ startDate: isoDate, endDate: isoDate, reason: text(120) });
export const icalUrlSchema = z.object({ url: z.string().trim().min(1, "Collez l'adresse du calendrier.").max(2000) });
export const syncIntervalSchema = z.object({ syncIntervalMinutes: integer(15, 1440) });

export const contactSettingsSchema = z.object({ contactEmail: optional(email), contactPhone: optional(phone), ownerEmail: optional(email) });
export const staySettingsSchema = z.object({
  checkInTime: time,
  checkOutTime: time,
  maxGuests: integer(1, 6),
  holdHours: integer(1, 168),
  bookingHorizonMonths: integer(1, 24),
  retentionMonths: integer(1, 60),
});
const line = text(300).transform((v) => v || null);
const paragraph = text(3000).transform((v) => v || null);
export const practicalSettingsSchema = z.object({ nearbyShops: paragraph, parkingInfo: paragraph });
export const legalSettingsSchema = z.object({ legalName: line, legalAddress: line, legalRegistration: line, hostingProvider: paragraph, mediatorInfo: paragraph, cancellationPolicy: paragraph });
export const welcomeSettingsSchema = z.object({
  welcomeAddress: paragraph,
  welcomeArrival: paragraph,
  welcomeRules: paragraph,
  welcomeDeparture: paragraph,
  welcomeContacts: paragraph,
  wifiName: line,
  wifiPassword: line,
  keyBoxCode: line,
  welcomeVisibleDaysBefore: integer(0, 30),
});
export const passwordSchema = z
  .object({ current: z.string().min(1, "Saisissez votre mot de passe actuel.").max(200), next: z.string().max(200), confirm: z.string().max(200) })
  .refine((v) => v.next === v.confirm, "Les deux nouveaux mots de passe sont différents.");

export const logisticsSchema = z.object({ id, arrivalTime: optional(time), departureTime: optional(time), preparation: z.enum(["TODO", "IN_PROGRESS", "READY"]), instructions: text(1000) });
export const taskSchema = z.object({ label: z.string().trim().min(1, "Décrivez la tâche.").max(120) });
export const linenSchema = z.object({ id: z.string().max(60).default(""), label: z.string().trim().min(1, "Nommez l'article.").max(60), quantity: integer(0, 999), minimum: integer(0, 999) });
export const issueSchema = z.object({ title: z.string().trim().min(1, "Décrivez le problème.").max(150), description: text(1000) });
export const inspectionSchema = z.object({ logisticsId: z.string().max(60).default(""), inspectedOn: isoDate, equipmentOk: checkbox, observations: text(2000) });
