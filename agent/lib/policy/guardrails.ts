import { type Change, isAnnounceable } from "../domain/types";

export const SECTIONS = ["new", "moved", "fixed", "action"] as const;
export type Section = (typeof SECTIONS)[number];

export interface NoteLine {
  section: Section;
  /** Ids of the changes this sentence is based on. */
  changeIds: string[];
  english: string;
  hindi: string;
}

const JARGON = /\b(refactor\w*|backend|api|gsp|5xx|kebab|ledger service|queue|feature flag|bug fixes and performance improvements)\b/i;

/** Returns every reason the draft is unsafe to show customers. Empty means it passed. */
export function checkDraft(lines: NoteLine[], changes: Change[]): string[] {
  const problems: string[] = [];
  const byId = new Map(changes.map((c) => [c.id, c]));
  const blocked = changes.filter((c) => !isAnnounceable(c.status));

  lines.forEach((line, i) => {
    const where = `Line ${i + 1}`;
    if (line.changeIds.length === 0) problems.push(`${where} cites no change.`);
    for (const id of line.changeIds) {
      const change = byId.get(id);
      if (!change) problems.push(`${where} cites unknown change ${id}.`);
      else if (!isAnnounceable(change.status)) {
        problems.push(`${where} announces ${id}, which is ${change.status}.`);
      }
    }
    const text = `${line.english} ${line.hindi}`;
    const pro = line.changeIds.some((id) => byId.get(id)?.status === "pro_only");
    if (pro && !(/\bPro\b/.test(line.english) && /Pro/.test(line.hindi))) {
      problems.push(`${where} is Pro only and must say "Pro" in both languages.`);
    }
    const jargon = line.english.match(JARGON);
    if (jargon) problems.push(`${where} uses engineering wording: "${jargon[0]}".`);
    for (const change of blocked) {
      const term = change.blockedTerms.find((t) => text.toLowerCase().includes(t));
      if (term) problems.push(`${where} mentions "${term}" from ${change.id} (${change.status}).`);
    }
  });

  const covered = (c: Change, sections: readonly Section[]) =>
    lines.some((l) => sections.includes(l.section) && l.changeIds.includes(c.id));
  for (const change of changes.filter((c) => isAnnounceable(c.status))) {
    if (change.customerMustNotice && !covered(change, ["moved", "action"])) {
      problems.push(`${change.id} changes where customers find something; add it under "moved" or "action".`);
    } else if (!covered(change, SECTIONS)) {
      problems.push(`${change.id} is live but missing from the notes.`);
    }
  }
  return problems;
}
