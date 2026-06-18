import { Pool } from "pg";
import type { AppEnv } from "../../config/env.js";

export function makePgPool(env: AppEnv) {
  return new Pool({ connectionString: env.postgresUrl });
}
