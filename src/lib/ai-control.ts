import crypto from "crypto";

type RateLimitRule = {
  maxRequests: number;
  windowMs: number;
};

type RateLimitState = {
  count: number;
  resetAt: number;
};

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const rateLimitStore = new Map<string, RateLimitState>();
const inFlightStore = new Map<string, Promise<unknown>>();
const resultCacheStore = new Map<string, CacheEntry<unknown>>();

const DEFAULT_CACHE_TTL_MS = Number(process.env.AI_RESULT_CACHE_TTL_MS ?? "3600000");

// In-memory stores are process-local. Suitable for single-instance/dev use.
// Multi-instance production setups need a shared store for strict global coordination.

export function checkUserRateLimit(userId: string, action: string, rule: RateLimitRule) {
  const now = Date.now();
  const key = `${userId}:${action}`;
  const current = rateLimitStore.get(key);

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + rule.windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (current.count >= rule.maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  current.count += 1;
  rateLimitStore.set(key, current);
  return { allowed: true, retryAfterSec: 0 };
}

export async function withRequestDedup<T>(
  dedupeKey: string,
  action: string,
  run: () => Promise<T>
): Promise<T> {
  const existing = inFlightStore.get(dedupeKey) as Promise<T> | undefined;
  if (existing) {
    console.info(`[ai-dedupe] Duplicate request prevented: ${action}`);
    return existing;
  }

  const promise = run().finally(() => {
    inFlightStore.delete(dedupeKey);
  });

  inFlightStore.set(dedupeKey, promise as Promise<unknown>);
  return promise;
}

export function getCachedAiResult<T>(cacheKey: string): T | null {
  const entry = resultCacheStore.get(cacheKey) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    resultCacheStore.delete(cacheKey);
    return null;
  }
  return entry.value;
}

export function setCachedAiResult<T>(cacheKey: string, value: T, ttlMs = DEFAULT_CACHE_TTL_MS) {
  resultCacheStore.set(cacheKey, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

export function normalizeForHash(input: string) {
  return input.replace(/\r\n/g, "\n").trim();
}

export function hashContent(input: string) {
  const normalized = normalizeForHash(input);
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

function stableSerialize(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;

  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const serialized = keys.map((k) => `${JSON.stringify(k)}:${stableSerialize(obj[k])}`);
  return `{${serialized.join(",")}}`;
}

export function hashPayload(payload: unknown) {
  return crypto.createHash("sha256").update(stableSerialize(payload)).digest("hex");
}
