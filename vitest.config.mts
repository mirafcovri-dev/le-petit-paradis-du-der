import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve("src") } },
  test: {
    environment: "node",
    globalSetup: "tests/global-setup.ts",
    // Une base jetable est partagée : les fichiers s'exécutent l'un après l'autre.
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      DATABASE_URL: "file:./tests/.tmp/test.db",
      APP_URL: "http://localhost:3000",
      AUTH_SECRET: "secret-de-test-auth-0123456789-abcdef",
      ICAL_FEED_SECRET: "secret-de-test-ical-0123456789-abcdef",
      ADMIN_SETUP_SECRET: "secret-de-test-setup-0123456789-abcd",
      CRON_SECRET: "secret-de-test-cron-0123456789-abcdef",
      STRIPE_SECRET_KEY: "",
      STRIPE_WEBHOOK_SECRET: "",
      SMTP_HOST: "",
      // Fuseau éloigné de Paris : révèle tout calcul de date dépendant de la machine.
      TZ: "America/New_York",
    },
  },
});
