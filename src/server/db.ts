import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { env } from "@/env";
import { PrismaClient } from "../../generated/prisma/wasm";

if (typeof globalThis.WebSocket !== "undefined") {
  neonConfig.webSocketConstructor = globalThis.WebSocket;
}

/** Neon’s serverless driver rejects `channel_binding`, which the hosted URL includes. */
function connectionString() {
  const url = new URL(env.DATABASE_URL);
  url.searchParams.delete("channel_binding");
  return url.toString();
}

const createPrismaClient = () =>
  new PrismaClient({
    adapter: new PrismaNeon({ connectionString: connectionString() }),
  });

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== "production") globalForPrisma.prisma = db;
