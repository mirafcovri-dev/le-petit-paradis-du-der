import { z } from "zod";
import { isIsoDate } from "../dates";
import { AppError } from "../errors";
import { parseEuros } from "../money";

export const isoDate = z.string({ error: "Choisissez une date." }).refine(isIsoDate, "Cette date n'est pas valide.");
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Cette adresse e-mail n'est pas valide."));
export const phone = z
  .string()
  .trim()
  .max(30, "Ce numéro est trop long.")
  .refine((v) => /^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, "").length >= 8, "Ce numéro de téléphone n'est pas valide.");
export const personName = (label: string) =>
  z.string().trim().min(1, `Indiquez votre ${label}.`).max(80, "Ce texte est trop long.").refine((v) => !/[<>\r\n]/.test(v), "Caractères non autorisés.");

/** Champs de formulaire : textes, montants et cases à cocher. */
export const text = (max: number) => z.string().trim().max(max, `${max} caractères maximum.`).default("");
export const euros = z.string().trim().transform((value, ctx) => {
  const cents = parseEuros(value);
  if (cents === null) ctx.addIssue({ code: "custom", message: "Indiquez un montant, par exemple 89 ou 89,50." });
  return cents ?? 0;
});
export const integer = (min: number, max: number) =>
  z.coerce.number({ error: "Indiquez un nombre." }).int("Indiquez un nombre entier.").min(min, `Minimum : ${min}.`).max(max, `Maximum : ${max}.`);
export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure attendue au format 16:00.");

export const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Vérifiez les informations saisies.";

export function parseOrThrow<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw new AppError("VALIDATION", firstIssue(result.error));
  return result.data;
}
