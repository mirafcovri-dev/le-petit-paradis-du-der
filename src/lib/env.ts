import { AppError } from "./errors";

const read = (name: string) => process.env[name]?.trim() || undefined;

function requiredSecret(name: string): string {
  const value = read(name);
  if (!value || value.length < 32) {
    throw new AppError("CONFIG", `Configuration incomplète : ${name} doit contenir au moins 32 caractères. Lancez « npm run setup ».`);
  }
  return value;
}

/** Lecture centralisée de l'environnement. Rien ici ne doit être importé par un composant client. */
export const env = {
  get databaseUrl() {
    return read("DATABASE_URL") ?? "file:./prisma/dev.db";
  },
  get appUrl() {
    return (read("APP_URL") ?? "http://localhost:3000").replace(/\/+$/, "");
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  get authSecret() {
    return requiredSecret("AUTH_SECRET");
  },
  get adminSetupSecret() {
    return requiredSecret("ADMIN_SETUP_SECRET");
  },
  get icalFeedSecret() {
    return requiredSecret("ICAL_FEED_SECRET");
  },
  get cronSecret() {
    return read("CRON_SECRET");
  },
  get airbnbIcalUrl() {
    return read("AIRBNB_ICAL_URL");
  },
  get internalScheduler() {
    return read("DISABLE_INTERNAL_SCHEDULER") !== "true";
  },
  /** null tant que l'envoi d'e-mails n'est pas configuré. */
  get smtp() {
    const host = read("SMTP_HOST");
    const from = read("SMTP_FROM");
    if (!host || !from) return null;
    return { host, from, port: Number(read("SMTP_PORT") ?? 587), user: read("SMTP_USER"), password: read("SMTP_PASSWORD") };
  },
  /** null tant que Stripe n'est pas configuré. */
  get stripe() {
    const secretKey = read("STRIPE_SECRET_KEY");
    const webhookSecret = read("STRIPE_WEBHOOK_SECRET");
    return secretKey && webhookSecret ? { secretKey, webhookSecret, testMode: secretKey.startsWith("sk_test_") } : null;
  },
};
