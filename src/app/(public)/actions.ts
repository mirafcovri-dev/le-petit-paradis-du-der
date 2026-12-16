"use server";

import { headers } from "next/headers";
import { toPublicError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/security/request";
import { contactSchema } from "@/lib/validation/booking";
import { parseOrThrow } from "@/lib/validation/common";
import { notifyContactMessage } from "@/services/notifications";

export interface ContactState {
  ok: boolean;
  message: string;
  values?: Record<"name" | "email" | "message", string>;
}

export async function sendContactMessage(_: ContactState | null, form: FormData): Promise<ContactState> {
  try {
    const { name, email, message } = parseOrThrow(contactSchema, Object.fromEntries(form));
    await enforceRateLimit("contact", clientIp(await headers()));
    await prisma.contactMessage.create({ data: { name, email, message } });
    await notifyContactMessage({ name, email, message });
    return { ok: true, message: "Merci, votre message est bien enregistré. Nous vous répondrons par e-mail." };
  } catch (error) {
    const get = (key: string) => String(form.get(key) ?? "");
    return { ok: false, message: toPublicError(error).message, values: { name: get("name"), email: get("email"), message: get("message") } };
  }
}
