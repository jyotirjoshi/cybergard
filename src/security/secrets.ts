import { readFileSync } from "node:fs";

export function hydrateFileBackedSecrets(raw: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const hydrated: NodeJS.ProcessEnv = { ...raw };

  for (const [key, value] of Object.entries(raw)) {
    if (!key.endsWith("_FILE")) {
      continue;
    }

    const targetKey = key.slice(0, -5);
    if (!targetKey) {
      continue;
    }

    if (hydrated[targetKey]) {
      continue;
    }

    if (typeof value !== "string" || !value.trim()) {
      continue;
    }

    const secret = readFileSync(value, "utf8").trim();
    if (secret) {
      hydrated[targetKey] = secret;
    }
  }

  return hydrated;
}
