import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { env } from "./env";

function createClient() {
  return new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: env.databaseUrl }),
    transactionOptions: { maxWait: 10_000, timeout: 15_000 },
  });
}

const store = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

// Une seule instance, y compris lors des rechargements à chaud en développement.
export const prisma = (store.prisma ??= createClient());

export type Tx = Prisma.TransactionClient;
