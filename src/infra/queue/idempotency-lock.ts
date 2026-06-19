import { Redis } from "ioredis";

export type PipelineRunIdentity = {
  tenantId: string;
  scopeHash: string;
  scheduleWindow: string;
};

export function buildRunIdempotencyKey(identity: PipelineRunIdentity): string {
  return `${identity.tenantId}+${identity.scopeHash}+${identity.scheduleWindow}`;
}

export function makePipelineRunIdempotencyKey(identity: PipelineRunIdentity): string {
  return buildRunIdempotencyKey(identity);
}

export type PipelineRunIdempotencyLock = {
  acquire: (key: string, ttlMs: number) => Promise<boolean>;
  release: (key: string) => Promise<void>;
};

export function makeIdempotencyLock(redisUrl: string) {
  const redis = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const lock: PipelineRunIdempotencyLock = {
    async acquire(key: string, ttlMs: number) {
      const result = await redis.set(key, "1", "PX", ttlMs, "NX");
      return result === "OK";
    },
    async release(key: string) {
      await redis.del(key);
    },
  };
  return lock;
}
