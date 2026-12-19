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

export type Db = PrismaClient;

/**
 * Cloudflare Workers forbid reusing a WebSocket opened by another request,
 * so each request gets its own client. `$disconnect` relies on `setImmediate`,
 * which the Edge runtime lacks; the socket closes when the request ends.
 */
export function withDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const db = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: connectionString() }),
  });
  return fn(db);
}
