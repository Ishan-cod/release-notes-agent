const DAY_MS = 86_400_000;

/** Computed in code so the model never does date arithmetic. */
export function releaseWindow(days: number, now = new Date()) {
  const since = new Date(now.getTime() - days * DAY_MS);
  const weekOf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
  return { since, weekOf };
}
