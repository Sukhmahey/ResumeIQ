import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function databaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "20");
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

function isUnreachable(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P1001"
  );
}

function createPrismaClient(): PrismaClient {
  const url = databaseUrl();
  const client = new PrismaClient(
    url ? { datasources: { db: { url } } } : undefined,
  );

  return client.$extends({
    query: {
      async $allOperations({ args, query }) {
        let lastError: unknown;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            return await query(args);
          } catch (error) {
            lastError = error;
            if (!isUnreachable(error) || attempt === 3) throw error;
            await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
          }
        }
        throw lastError;
      },
    },
  }) as unknown as PrismaClient;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
