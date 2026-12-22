import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  __rtRentalsRedis?: Redis | null;
  __rtRentalsRedisUrl?: string;
};

export const CACHE_KEYS = {
  PUBLIC_CATALOG: "rt:catalog:public:v1",
  ADMIN_ANALYTICS: "rt:analytics:admin:v1",
  geoSearch: (query: string) =>
    `rt:geo:search:v1:${query.trim().toLowerCase().replace(/\s+/g, " ")}`,
  geoReverse: (lat: number, lng: number) =>
    `rt:geo:rev:v1:${lat.toFixed(3)}:${lng.toFixed(3)}`,
  geoRoute: (fromLat: number, fromLng: number, toLat: number, toLng: number) =>
    `rt:geo:route:v1:${fromLat.toFixed(3)},${fromLng.toFixed(3)}:${toLat.toFixed(3)},${toLng.toFixed(3)}`,
  otpPhoneRate: (phone: string) => `rt:rl:otp:phone:${phone}`,
  otpIpRate: (ip: string) => `rt:rl:otp:ip:${ip}`,
} as const;

export function isRedisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL && process.env.REDIS_URL.trim().length > 0);
}

export function getRedis(): Redis | null {
  const url = process.env.REDIS_URL?.trim();
  if (!url) return null;

  if (globalForRedis.__rtRentalsRedis && globalForRedis.__rtRentalsRedisUrl === url) {
    return globalForRedis.__rtRentalsRedis;
  }

  const client = new Redis(url, {
    lazyConnect: true,
    connectTimeout: 1500,
    commandTimeout: 1500,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (times) => {
      if (times > 3) return null;
      return Math.min(times * 250, 1000);
    },
  });

  // Prevent unhandled 'error' events from crashing Node when Redis is temporarily down
  client.on("error", () => {});

  globalForRedis.__rtRentalsRedis = client;
  globalForRedis.__rtRentalsRedisUrl = url;
  return client;
}

async function getReadyRedis(): Promise<Redis | null> {
  const client = getRedis();
  if (!client) return null;

  try {
    if (client.status === "wait" || client.status === "end") {
      await client.connect();
    }
    if (client.status !== "ready") {
      return null;
    }
    return client;
  } catch {
    return null;
  }
}

export async function checkRedisHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  latencyMs?: number;
}> {
  if (!isRedisConfigured()) {
    return { configured: false, connected: false };
  }

  const start = Date.now();
  try {
    const client = await getReadyRedis();
    if (!client) return { configured: true, connected: false };
    const pong = await client.ping();
    return {
      configured: true,
      connected: pong === "PONG",
      latencyMs: Date.now() - start,
    };
  } catch {
    return { configured: true, connected: false };
  }
}

export async function cacheGetOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
  shouldCache?: (value: T) => boolean
): Promise<{ value: T; cacheStatus: "hit" | "miss" | "bypass" }> {
  const client = await getReadyRedis();
  if (!client) {
    return { value: await fetcher(), cacheStatus: "bypass" };
  }

  try {
    const cached = await client.get(key);
    if (cached !== null) {
      return { value: JSON.parse(cached) as T, cacheStatus: "hit" };
    }
  } catch {
    // Fall through to live fetch on cache read error
  }

  const value = await fetcher();

  if (!shouldCache || shouldCache(value)) {
    try {
      await client.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch {
      // Ignore cache write errors
    }
  }

  return { value, cacheStatus: "miss" };
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const client = await getReadyRedis();
  if (!client) return;
  try {
    await client.del(...keys);
  } catch {
    // Ignore invalidation errors when Redis is offline
  }
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{
  allowed: boolean;
  count: number;
  retryAfterSeconds: number;
  enforcedBy: "redis" | "bypass";
}> {
  const client = await getReadyRedis();
  if (!client) {
    return {
      allowed: true,
      count: 0,
      retryAfterSeconds: 0,
      enforcedBy: "bypass",
    };
  }

  try {
    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, windowSeconds);
    }
    const ttl = await client.ttl(key);
    return {
      allowed: count <= limit,
      count,
      retryAfterSeconds: ttl > 0 ? ttl : windowSeconds,
      enforcedBy: "redis",
    };
  } catch {
    return {
      allowed: true,
      count: 0,
      retryAfterSeconds: 0,
      enforcedBy: "bypass",
    };
  }
}
