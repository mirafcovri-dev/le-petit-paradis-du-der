/**
 * Restaure une sauvegarde. Arrêtez le site avant. La base actuelle est d'abord mise de côté.
 * Usage : npm run db:restore -- backups/petit-paradis-AAAA-MM-JJ-HH-MM-SS.db
 */
import { copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { BACKUP_DIR, databaseFile, timestamp } from "./db-file";

/** Remplacer la base sous un site en marche peut l'endommager. */
async function siteIsRunning(): Promise<boolean> {
  const url = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  try {
    return (await fetch(`${url}/api/availability`, { signal: AbortSignal.timeout(5_000) })).ok;
  } catch {
    return false;
  }
}

async function main() {
  const source = process.argv[2];
  if (!source || !existsSync(source)) throw new Error("Indiquez le fichier à restaurer : npm run db:restore -- backups/fichier.db");

  if (await siteIsRunning()) throw new Error("Le site fonctionne encore. Arrêtez-le, puis relancez la restauration.");

  const backup = new Database(source, { readonly: true });
  const valid = backup.pragma("integrity_check", { simple: true }) === "ok";
  const known = backup.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'Booking'").get();
  backup.close();
  if (!valid || !known) throw new Error("Ce fichier n'est pas une sauvegarde valide du site.");

  const target = databaseFile();
  if (existsSync(target)) {
    mkdirSync(BACKUP_DIR, { recursive: true });
    const aside = path.join(BACKUP_DIR, `avant-restauration-${timestamp()}.db`);
    const current = new Database(target);
    await current.backup(aside);
    current.close();
    console.log(`Base actuelle mise de côté : ${aside}`);
  }
  for (const suffix of ["-wal", "-shm", "-journal"]) rmSync(target + suffix, { force: true });
  copyFileSync(source, target);
  console.log("Restauration terminée. Lancez « npm run db:migrate », puis redémarrez le site.");
}

main().catch((error: unknown) => {
  console.error("Échec de la restauration :", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
