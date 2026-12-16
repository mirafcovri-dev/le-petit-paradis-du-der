import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

export default function setup() {
  rmSync("tests/.tmp", { recursive: true, force: true });
  mkdirSync("tests/.tmp", { recursive: true });
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: "file:./tests/.tmp/test.db" }, stdio: "pipe" });
}
