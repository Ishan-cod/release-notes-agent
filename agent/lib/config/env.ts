/** The only place that reads process.env at runtime. */
export function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function requireEnv(name: string): string {
  const value = optionalEnv(name);
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export function listEnv(name: string): string[] {
  return (optionalEnv(name) ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

export function dataSource(): "fixtures" | "live" {
  const value = optionalEnv("DATA_SOURCE") ?? "fixtures";
  if (value !== "fixtures" && value !== "live") {
    throw new Error(`DATA_SOURCE must be "fixtures" or "live", got "${value}".`);
  }
  return value;
}

export function lookbackDays(): number {
  const days = Number(optionalEnv("LOOKBACK_DAYS") ?? 7);
  return Number.isFinite(days) && days > 0 ? days : 7;
}
