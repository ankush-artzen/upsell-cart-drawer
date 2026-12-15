import { createRequire } from "node:module";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const log: Array<"error" | "warn"> =
  process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];

function isReady(client: PrismaClient | undefined) {
  if (!client) return false;
  const models = client as PrismaClient & {
    discountRule?: { findMany?: unknown };
    discountSettings?: { findUnique?: unknown };
  };
  return (
    typeof models.discountRule?.findMany === "function" &&
    typeof models.discountSettings?.findUnique === "function"
  );
}

function clientFromDisk() {
  const nodeRequire = createRequire(path.join(process.cwd(), "package.json"));
  for (const key of Object.keys(nodeRequire.cache)) {
    if (
      key.includes(`${path.sep}.prisma${path.sep}client`) ||
      key.includes(`${path.sep}@prisma${path.sep}client`)
    ) {
      delete nodeRequire.cache[key];
    }
  }
  const Loaded = nodeRequire("@prisma/client").PrismaClient as typeof PrismaClient;
  return new Loaded({ log });
}

function createPrismaClient() {
  const client = new PrismaClient({ log });
  if (process.env.NODE_ENV === "production" || isReady(client)) return client;
  void client.$disconnect();
  return clientFromDisk();
}

if (globalForPrisma.prisma && !isReady(globalForPrisma.prisma)) {
  void globalForPrisma.prisma.$disconnect();
  globalForPrisma.prisma = undefined;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
