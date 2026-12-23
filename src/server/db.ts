import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const store = globalThis as unknown as { prisma?: PrismaClient };
function create() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
}
/** Created on first use, so building the site does not need a database. */
export const db = new Proxy({} as PrismaClient, { get: (_, k) => { store.prisma ??= create(); return Reflect.get(store.prisma, k); } });
