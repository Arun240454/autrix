import "server-only";
import type { PrismaClient } from "@prisma/client";
import { env } from "@/lib/env";
import { createPrismaClient } from "@/lib/prisma-factory";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  createPrismaClient(env().DATABASE_URL, env().NODE_ENV === "development" ? ["warn", "error"] : ["error"]);

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
