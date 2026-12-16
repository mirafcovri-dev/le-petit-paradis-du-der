/** Crée .env depuis .env.example et remplit les secrets manquants, sans toucher aux valeurs existantes. */
import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env");
  console.log("Fichier .env créé.");
}
let content = readFileSync(".env", "utf8");
for (const name of ["AUTH_SECRET", "ADMIN_SETUP_SECRET", "ICAL_FEED_SECRET", "CRON_SECRET"]) {
  const empty = new RegExp(`^${name}=(?:""|'')?[ \\t]*$`, "m");
  if (empty.test(content)) {
    content = content.replace(empty, `${name}="${randomBytes(32).toString("base64url")}"`);
    console.log(`${name} généré.`);
  }
}
writeFileSync(".env", content, { mode: 0o600 });
console.log("Configuration prête. Étapes suivantes : npm run db:init, puis npm run admin:create.");
