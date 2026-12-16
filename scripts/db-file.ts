import "./load-env";
import path from "node:path";

export const BACKUP_DIR = "backups";

export function databaseFile(): string {
  const url = process.env.DATABASE_URL || "file:./prisma/dev.db";
  if (!url.startsWith("file:")) throw new Error("Ces scripts concernent SQLite. Pour PostgreSQL, utilisez pg_dump et pg_restore.");
  return path.resolve(url.slice("file:".length).split("?")[0]!);
}

export const timestamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
