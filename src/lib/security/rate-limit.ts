import { Redis } from "@upstash/redis";
import { sql } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import { rateLimitBuckets } from "@/db/schema";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  if (!redisClient) {
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

/**
 * Enforces rate limits using Upstash Redis when configured, with automatic
 * PostgreSQL bucket fallback so brute-force & OTP abuse protection works everywhere.
 */
export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const bucketKey = `vr:rl:${params.key}`;
      const hits = await redis.incr(bucketKey);
      if (hits === 1) {
        await redis.expire(bucketKey, params.windowSeconds);
      }
      const ttl = await redis.ttl(bucketKey);
      const retryAfter = ttl > 0 ? ttl : params.windowSeconds;
      return {
        allowed: hits <= params.limit,
        remaining: Math.max(0, params.limit - hits),
        retryAfterSeconds: retryAfter,
      };
    } catch {
      // Fall through cleanly to Postgres bucket fallback
    }
  }

  const db = await bootstrapDatabase();
  const now = new Date();
  const resetAt = new Date(now.getTime() + params.windowSeconds * 1000);
  const bucketKey = `rl:${params.key}`;

  // Atomic reset if expired else increment
  const rows = await db
    .insert(rateLimitBuckets)
    .values({
      key: bucketKey,
      hits: 1,
      resetAt,
    })
    .onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        hits: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= NOW() THEN 1 ELSE ${rateLimitBuckets.hits} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= NOW() THEN ${resetAt} ELSE ${rateLimitBuckets.resetAt} END`,
      },
    })
    .returning({
      hits: rateLimitBuckets.hits,
      resetAt: rateLimitBuckets.resetAt,
    });

  const row = rows[0];
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((new Date(row.resetAt).getTime() - Date.now()) / 1000)
  );

  return {
    allowed: row.hits <= params.limit,
    remaining: Math.max(0, params.limit - row.hits),
    retryAfterSeconds,
  };
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
