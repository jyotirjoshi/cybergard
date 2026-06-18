import Redis from "ioredis";

export function makeIdempotencyLock(redisUrl: string) {
  const redis = new Redis(redisUrl, { maxRetriesPerRequest: null });
  return {
    async acquire(key: string, ttlMs: number) {
      const result = await redis.set(key, "1", "PX", ttlMs, "NX");
      return result === "OK";
    },
    async release(key: string) {
      await redis.del(key);
    },
  };
}
