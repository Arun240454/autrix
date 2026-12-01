import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";

/**
 * Neon URLs use the serverless WebSocket driver adapter (Vercel-friendly);
 * any other Postgres (local Docker, CI) uses Prisma's default engine.
 * Shared by the app (src/lib/db.ts), prisma/seed.ts and scripts/.
 */
export function createPrismaClient(
  connectionString: string,
  log: Array<"query" | "info" | "warn" | "error"> = ["error"],
): PrismaClient {
  if (/\.neon\.tech\b/.test(connectionString)) {
    return new PrismaClient({ adapter: new PrismaNeon({ connectionString }), log });
  }
  return new PrismaClient({ datasourceUrl: connectionString, log });
}
