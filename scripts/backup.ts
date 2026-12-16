/** Copie cohérente de la base, possible même quand le site tourne. Usage : npm run db:backup */
import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { BACKUP_DIR, databaseFile, timestamp } from "./db-file";

async function main() {
  mkdirSync(BACKUP_DIR, { recursive: true });
  const target = path.join(BACKUP_DIR, `petit-paradis-${timestamp()}.db`);
  const db = new Database(databaseFile(), { readonly: true, fileMustExist: true });
  await db.backup(target);
  db.close();

  const copy = new Database(target, { readonly: true });
  const check = copy.pragma("integrity_check", { simple: true });
  copy.close();
  if (check !== "ok") throw new Error("La sauvegarde est endommagée : recommencez.");
  console.log(`Sauvegarde vérifiée : ${target}\nElle contient des données personnelles : conservez-la dans un endroit protégé.`);
}

main().catch((error: unknown) => {
  console.error("Échec de la sauvegarde :", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
