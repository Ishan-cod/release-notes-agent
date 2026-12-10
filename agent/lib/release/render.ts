import { createHash } from "node:crypto";
import { type NoteLine, SECTIONS, type Section } from "../policy/guardrails";

const HEADINGS: Record<Section, [string, string]> = {
  new: ["What's new", "नया क्या है"],
  moved: ["What moved", "क्या अपनी जगह से हटा है"],
  fixed: ["Also fixed", "ये भी ठीक किया"],
  action: ["You need to do this", "आपको यह करना है"],
};

function render(lines: NoteLine[], language: 0 | 1): string {
  return SECTIONS.flatMap((section) => {
    const own = lines.filter((l) => l.section === section);
    if (own.length === 0) return [];
    const bullets = own.map((l) => `• ${language === 0 ? l.english : l.hindi}`);
    return [[`*${HEADINGS[section][language]}*`, ...bullets].join("\n")];
  }).join("\n\n");
}

export function renderNotes(lines: NoteLine[]): string {
  return [render(lines, 0), render(lines, 1)].join("\n\n———\n\n");
}

/** Binds an approval to exact content: any edit produces a new id. */
export function draftId(customerNotes: string, briefing: string): string {
  return createHash("sha256").update(`${customerNotes}\0${briefing}`).digest("hex").slice(0, 10);
}
