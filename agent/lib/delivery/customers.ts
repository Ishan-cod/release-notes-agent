import { optionalEnv } from "../config/env";

/** Webhook adapter for email, WhatsApp broadcast or an in-app page. Plain text, not HTML. */
export async function sendToCustomers(
  weekOf: string,
  text: string,
  idempotencyKey: string,
): Promise<"sent" | "dry_run"> {
  const url = optionalEnv("CUSTOMER_WEBHOOK_URL");
  if (!url) return "dry_run";
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ weekOf, subject: `What's new, week of ${weekOf}`, text }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Customer delivery failed with ${res.status}. Nothing is marked published.`);
  return "sent";
}
