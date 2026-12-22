import { PrismaClient } from "@prisma/client";

// Mencegah multiple client instances di environment Node.js development
const globalForPrisma = global as unknown as { prisma: PrismaClient };

function resolveDatasourceUrl(): string | undefined {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return undefined;
  // Aktifkan mode pgbouncer otomatis saat terhubung ke transaction pooler (:6543) untuk mencegah error 42P05
  if (rawUrl.includes(":6543/") && !rawUrl.includes("pgbouncer=true")) {
    const sep = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${sep}pgbouncer=true`;
  }
  return rawUrl;
}

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    datasourceUrl: resolveDatasourceUrl(),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
