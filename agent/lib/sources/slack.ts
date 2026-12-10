import { requireEnv } from "../config/env";
import { getJson } from "./http";

export interface SlackThread {
  ts: string;
  text: string;
  replies: string[];
}

interface Message {
  ts: string;
  text?: string;
  subtype?: string;
  reply_count?: number;
  latest_reply?: string;
}

interface Page {
  ok: boolean;
  error?: string;
  messages?: Message[];
  response_metadata?: { next_cursor?: string };
}

async function pages(method: string, params: Record<string, string>): Promise<Message[]> {
  const messages: Message[] = [];
  let cursor = "";
  do {
    const query = new URLSearchParams({ ...params, limit: "100", ...(cursor ? { cursor } : {}) });
    const page = await getJson<Page>(
      `https://slack.com/api/${method}?${query}`,
      { headers: { Authorization: `Bearer ${requireEnv("SLACK_BOT_TOKEN")}` } },
      "Slack",
    );
    if (!page.ok) throw new Error(`Slack ${method}: ${page.error}`);
    messages.push(...(page.messages ?? []));
    cursor = page.response_metadata?.next_cursor ?? "";
  } while (cursor);
  return messages;
}

/**
 * Reads #product including thread replies: facts like "Pro plan only" live in threads.
 * Looks back further than the release window so late replies to older posts are seen.
 */
export async function fetchProductThreads(since: Date): Promise<SlackThread[]> {
  const channel = requireEnv("SLACK_PRODUCT_CHANNEL_ID");
  const sinceTs = since.getTime() / 1000;
  const history = await pages("conversations.history", {
    channel,
    oldest: String(sinceTs - 21 * 86_400),
  });

  const threads: SlackThread[] = [];
  for (const message of history) {
    if (message.subtype) continue;
    const active = Math.max(Number(message.ts), Number(message.latest_reply ?? 0));
    if (active < sinceTs) continue;
    const replies = message.reply_count
      ? (await pages("conversations.replies", { channel, ts: message.ts }))
          .filter((m) => m.ts !== message.ts)
          .map((m) => m.text ?? "")
      : [];
    threads.push({ ts: message.ts, text: message.text ?? "", replies });
  }
  return threads;
}
