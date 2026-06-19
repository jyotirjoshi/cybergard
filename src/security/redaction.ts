const patterns = [/api[_-]?key/gi, /token/gi, /password/gi, /secret/gi];

export function redact(input: unknown): unknown {
  if (typeof input === "string") {
    let output = input;
    for (const pattern of patterns) {
      output = output.replace(pattern, "[REDACTED]");
    }
    return output;
  }

  if (Array.isArray(input)) {
    return input.map((item) => redact(item));
  }

  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      out[key] = patterns.some((pattern) => pattern.test(key)) ? "[REDACTED]" : redact(value);
    }
    return out;
  }

  return input;
}
