import { z } from "zod";
import { email, euros, isoDate, personName, phone, text } from "./common";

const stay = {
  arrival: isoDate,
  departure: isoDate,
  adults: z.coerce.number().int().min(1, "Le séjour doit compter au moins un adulte.").max(20),
  children: z.coerce.number().int().min(0).max(20).default(0),
};

export const quoteSchema = z.object({ ...stay, withCleaning: z.boolean().default(false) });

export const guestSchema = z.object({ firstName: personName("prénom"), lastName: personName("nom"), email, phone });

export const bookingRequestSchema = z.object({
  ...stay,
  withCleaning: z.boolean().default(false),
  guest: guestSchema,
  message: text(1000),
  acceptTerms: z.literal(true, "Acceptez les conditions de location pour envoyer votre demande."),
  expectedTotalCents: z.number().int().min(0),
  idempotencyKey: z.uuid(),
  /** Piège à robots : champ invisible, toujours vide pour un humain. */
  website: z.string().max(0).optional(),
});
export type BookingRequest = z.output<typeof bookingRequestSchema>;

/** Saisie par les propriétaires : e-mail et téléphone facultatifs. */
export const manualBookingSchema = z.object({
  ...stay,
  withCleaning: z.boolean(),
  guest: z.object({
    firstName: personName("prénom"),
    lastName: personName("nom"),
    email: z.union([z.literal(""), email]),
    phone: z.union([z.literal(""), phone]),
  }),
  accommodationCents: z.union([z.literal("").transform(() => null), euros]),
  internalNotes: text(2000),
});
export type ManualBooking = z.output<typeof manualBookingSchema>;

export const contactSchema = z.object({
  name: personName("nom"),
  email,
  message: z.string().trim().min(10, "Votre message est un peu court.").max(2000, "2000 caractères maximum."),
  website: z.string().max(0).optional(),
});

