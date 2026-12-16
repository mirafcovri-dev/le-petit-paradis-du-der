import nodemailer from "nodemailer";
import type { EmailStatus } from "@/generated/prisma/client";
import { env } from "../env";
import { prisma } from "../prisma";

export interface Email {
  to: string;
  subject: string;
  text: string;
  bookingId?: string;
  replyTo?: string;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function toHtml(text: string): string {
  const body = escapeHtml(text)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${p.replace(/\n/g, "<br>").replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" style="color:#23483a">${url}</a>`)}</p>`)
    .join("");
  return `<div style="background:#f7f3ec;padding:24px"><div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:28px;font:16px/1.55 Arial,sans-serif;color:#26302b"><p style="margin:0 0 20px;font:22px Georgia,serif;color:#23483a">Le petit Paradis du Der</p>${body}</div></div>`;
}

/**
 * Envoie un e-mail et en garde une trace. Ne lève jamais d'erreur : un problème d'e-mail
 * ne doit pas annuler une réservation. Sans SMTP, l'e-mail est enregistré comme « non envoyé ».
 */
export async function sendEmail({ to, subject, text, bookingId, replyTo }: Email): Promise<EmailStatus> {
  const smtp = env.smtp;
  let status: EmailStatus = "NOT_SENT";
  let error: string | null = null;
  if (!smtp) {
    console.info(`[e-mail NON ENVOYÉ : SMTP non configuré] ${subject}`);
  } else {
    try {
      const transport = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        requireTLS: smtp.port !== 465 && env.isProduction,
        auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
        connectionTimeout: 8_000,
        greetingTimeout: 8_000,
        socketTimeout: 12_000,
      });
      await transport.sendMail({ from: smtp.from, to, subject, text, html: toHtml(text), replyTo });
      status = "SENT";
    } catch (e) {
      status = "FAILED";
      error = e instanceof Error ? e.message.slice(0, 300) : "Erreur inconnue";
      console.error("[e-mail] échec de l'envoi :", error);
    }
  }
  await prisma.emailLog.create({ data: { recipient: to, subject, body: text, bookingId, status, error } });
  return status;
}
