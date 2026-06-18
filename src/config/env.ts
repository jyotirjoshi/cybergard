import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  POSTGRES_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  S3_ENDPOINT: z.string().min(1).optional(),
  S3_BUCKET: z.string().min(1).optional(),
});

export type AppEnv = {
  nodeEnv: "development" | "test" | "production";
  postgresUrl: string;
  redisUrl: string;
  s3Endpoint?: string;
  s3Bucket?: string;
};

export function loadEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const parsed = schema.parse(raw);

  return {
    nodeEnv: parsed.NODE_ENV,
    postgresUrl: parsed.POSTGRES_URL,
    redisUrl: parsed.REDIS_URL,
    s3Endpoint: parsed.S3_ENDPOINT,
    s3Bucket: parsed.S3_BUCKET,
  };
}
