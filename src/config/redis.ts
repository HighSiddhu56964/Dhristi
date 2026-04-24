/**
 * Redis Connection Factory
 * 
 * All Redis access in the Drishti system MUST go through this factory.
 * Supports Redis Streams for event-driven CEP alerting (Phase 3).
 * 
 * Feature-gated: ENABLE_ALERTS must be 'true' to activate.
 */

import Redis from "ioredis";

let client: Redis | null = null;
let subscriber: Redis | null = null;

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  keyPrefix?: string;
}

function getConfig(): RedisConfig {
  return {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || "0", 10),
    keyPrefix: "drishti:",
  };
}

/**
 * Get or create the primary Redis client (for writes, reads, streams).
 */
export function getRedisClient(): Redis {
  if (!client) {
    const config = getConfig();
    client = new Redis({
      host: config.host,
      port: config.port,
      password: config.password,
      db: config.db,
      keyPrefix: config.keyPrefix,
      maxRetriesPerRequest: 3,
      retryStrategy(times: number) {
        if (times > 5) {
          console.error("[Redis] Max retries reached, giving up");
          return null;
        }
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    client.on("connect", () => console.log("[Redis] ✅ Connected"));
    client.on("error", (err) => console.error("[Redis] ❌ Error:", err.message));
    client.on("close", () => console.log("[Redis] 🔌 Connection closed"));
  }
  return client;
}

/**
 * Get or create a dedicated subscriber client (for pub/sub and stream reading).
 * Redis requires a separate connection for blocking reads.
 */
export function getRedisSubscriber(): Redis {
  if (!subscriber) {
    const config = getConfig();
    subscriber = new Redis({
      host: config.host,
      port: config.port,
      password: config.password,
      db: config.db,
      maxRetriesPerRequest: 3,
      retryStrategy(times: number) {
        if (times > 5) return null;
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    subscriber.on("connect", () => console.log("[Redis:Sub] ✅ Connected"));
    subscriber.on("error", (err) => console.error("[Redis:Sub] ❌ Error:", err.message));
  }
  return subscriber;
}

/**
 * Initialize Redis connections. Returns true if successful.
 */
export async function initRedis(): Promise<boolean> {
  try {
    const c = getRedisClient();
    await c.connect();
    const pong = await c.ping();
    console.log(`[Redis] PING → ${pong}`);
    return true;
  } catch (err) {
    console.warn("[Redis] ⚠️  Could not connect — alerting disabled:", 
      err instanceof Error ? err.message : err);
    return false;
  }
}

/**
 * Gracefully close all Redis connections.
 */
export async function closeRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
    console.log("[Redis] 🔌 Client closed");
  }
  if (subscriber) {
    await subscriber.quit();
    subscriber = null;
    console.log("[Redis:Sub] 🔌 Subscriber closed");
  }
}

// ─── Stream Helpers ──────────────────────────────────────────────────────────

export const STREAM_KEYS = {
  GRAPH_EVENTS: "stream:graph_events",
  ALERTS: "stream:alerts",
  CEP_TRIGGERS: "stream:cep_triggers",
} as const;

/**
 * Publish an event to a Redis Stream.
 */
export async function publishToStream(
  streamKey: string,
  fields: Record<string, string>
): Promise<string | null> {
  try {
    const c = getRedisClient();
    const id = await c.xadd(streamKey, "*", ...Object.entries(fields).flat());
    return id;
  } catch (err) {
    console.error(`[Redis] Failed to publish to ${streamKey}:`, 
      err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Read recent entries from a Redis Stream.
 */
export async function readFromStream(
  streamKey: string,
  count: number = 50
): Promise<Array<{ id: string; fields: Record<string, string> }>> {
  try {
    const c = getRedisClient();
    const entries = await c.xrevrange(streamKey, "+", "-", "COUNT", count);
    return entries.map(([id, fields]) => {
      const fieldObj: Record<string, string> = {};
      for (let i = 0; i < fields.length; i += 2) {
        fieldObj[fields[i]] = fields[i + 1];
      }
      return { id, fields: fieldObj };
    });
  } catch (err) {
    console.error(`[Redis] Failed to read from ${streamKey}:`,
      err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Trim a stream to keep only the most recent N entries.
 */
export async function trimStream(streamKey: string, maxLen: number = 10000): Promise<void> {
  try {
    const c = getRedisClient();
    await c.xtrim(streamKey, "MAXLEN", "~", maxLen);
  } catch (err) {
    console.error(`[Redis] Failed to trim ${streamKey}:`,
      err instanceof Error ? err.message : err);
  }
}
