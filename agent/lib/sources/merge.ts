import type { RawChange, SourceResult } from "../domain/types";
import type { SlackThread } from "./slack";

export const TICKET_KEY = /\b[A-Z][A-Z0-9]+-\d+\b/g;
const REVERT = /^\s*(revert|rollback)\b/i;
/** English and Hinglish hints that a message reports something shipped. */
const SHIPPED = /\b(shipped|deployed|released|live|push(ed)?|ab .{0,40}\bbhi)\b/i;

/**
 * Joins the three sources:
 * - a PR that names a known ticket is folded into it (reverts stay separate),
 * - Slack discussion naming a change is attached as context,
 * - a "we shipped it" message naming nothing becomes its own candidate.
 */
export function mergeSources(
  tickets: RawChange[],
  prs: RawChange[],
  threads: SlackThread[],
): Pick<SourceResult, "changes" | "otherMessages"> {
  const byId = new Map(tickets.map((t) => [t.id, { ...t, context: [...t.context] }]));
  const changes: RawChange[] = [...byId.values()];

  for (const pr of prs) {
    const ticket = (pr.title.match(TICKET_KEY) ?? []).map((k) => byId.get(k)).find(Boolean);
    if (ticket && !REVERT.test(pr.title)) {
      ticket.context.push(`${pr.id}: ${pr.title} ${pr.description}`.trim());
    } else {
      changes.push({ ...pr, context: [...pr.context] });
    }
  }

  const otherMessages: string[] = [];
  for (const thread of threads) {
    const all = [thread.text, ...thread.replies];
    const mentioned = changes.filter((c) =>
      all.some((line) => new RegExp(`${c.id.replace("#", "#?")}\\b`, "i").test(line)),
    );
    if (mentioned.length > 0) {
      mentioned.forEach((c) => c.context.push(...all));
    } else if (SHIPPED.test(thread.text)) {
      changes.push({
        source: "slack",
        id: `slack-${thread.ts}`,
        title: thread.text,
        description: "",
        context: thread.replies,
      });
    } else {
      otherMessages.push(all.join(" / "));
    }
  }
  return { changes, otherMessages };
}
