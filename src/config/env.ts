import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  POSTGRES_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
});

export type AppEnv = {
  nodeEnv: "development" | "test" | "production";
  postgresUrl: string;
  redisUrl: string;
};

export function loadEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const parsed = schema.parse(raw);

  return {
    nodeEnv: parsed.NODE_ENV,
    postgresUrl: parsed.POSTGRES_URL,
    redisUrl: parsed.REDIS_URL,
  };
}
