import type { Change, RawChange, Status } from "../domain/types";
import { TICKET_KEY } from "../sources/merge";
import type { Registry } from "./availability";

const REVERT = /^\s*(revert|rollback)\b/i;
const NOT_LIVE = /\b(beta|feature[- ]?flag(ged)?|behind a flag|not (yet )?live|dark launch)\b/i;
const PRO = /\bpro(\s+plan)?\s+(only|users?|customers?)\b|\bonly\s+(for|on)\s+(the\s+)?pro\b|\bpro plan\b/i;
const INTERNAL = /^\s*(refactor|chore|ci|build|test|docs|deps)\b|\brefactor\b|\bbump\b/i;
const MOVED = /\b(move[ds]?|renamed?|removed?|relocat\w*)\b/i;

function revertedTerms(title: string): string[] {
  const subject = title
    .replace(REVERT, "")
    .replace(TICKET_KEY, "")
    .split(/[,:;(]| - /)[0]!
    .replace(/["']/g, "")
    .trim()
    .toLowerCase();
  return subject ? [subject, subject.replace(/s$/, "")] : [];
}

/**
 * Fails closed: nothing is announced unless something says it is live.
 * When sources disagree, the most restrictive one wins.
 */
export function classify(changes: RawChange[], registry: Registry): Change[] {
  const revertedKeys = new Set(
    changes.filter((c) => REVERT.test(c.title)).flatMap((c) => c.title.match(TICKET_KEY) ?? []),
  );

  return changes.map((change) => {
    const entry = registry[change.id];
    const own = `${change.title} ${change.description}`;
    const everything = `${own} ${change.context.join(" ")}`;
    let terms = entry?.terms ?? [];

    const decide = (): [Status, string] => {
      if (REVERT.test(change.title)) {
        terms = [...terms, ...revertedTerms(change.title)];
        return ["reverted", "This change rolls a feature back."];
      }
      if (revertedKeys.has(change.id)) return ["reverted", "A later change reverted this."];
      if (entry?.scope === "internal" || INTERNAL.test(change.title)) {
        return ["internal", "Engineering work with no customer-visible behaviour."];
      }
      if (entry?.scope === "beta" || NOT_LIVE.test(everything)) {
        return ["not_live", "Behind a flag or in beta, so not available to everyone."];
      }
      if (change.source === "slack") {
        return ["needs_confirmation", "Only a Slack message, with no ticket or PR. A person must confirm it."];
      }
      if (entry?.scope === "pro" || PRO.test(everything)) {
        return ["pro_only", "Live for the Pro plan only."];
      }
      if (entry?.scope === "all") return ["public", "Confirmed live for all customers."];
      return ["needs_confirmation", "Done or merged, but nothing confirms it is live."];
    };

    const [status, reason] = decide();
    return {
      ...change,
      status,
      reason,
      customerMustNotice: entry?.mustNotice ?? MOVED.test(change.title),
      blockedTerms: terms,
    };
  });
}
