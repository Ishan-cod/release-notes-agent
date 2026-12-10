import { optionalEnv, requireEnv } from "../config/env";

/** Posts to support and sales. A dry run is allowed only while customer delivery is also off. */
export async function sendToTeams(text: string): Promise<"sent" | "dry_run"> {
  const channel = optionalEnv("SLACK_TEAMS_CHANNEL_ID");
  if (!channel) {
    if (optionalEnv("CUSTOMER_WEBHOOK_URL")) {
      throw new Error("SLACK_TEAMS_CHANNEL_ID is required once customer delivery is configured.");
    }
    return "dry_run";
  }
  const res = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("SLACK_BOT_TOKEN")}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({ channel, text }),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json()) as { ok: boolean; error?: string };
  if (!data.ok) throw new Error(`Slack post failed: ${data.error}`);
  return "sent";
}
