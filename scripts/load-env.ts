import { existsSync } from "node:fs";

// À importer en premier : les scripts lisent .env comme le fait Next.js.
if (existsSync(".env")) process.loadEnvFile(".env");
