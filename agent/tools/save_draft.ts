import { defineTool } from "eve/tools";
import { z } from "zod";
import { checkDraft, SECTIONS } from "../lib/policy/guardrails";
import { draftId, renderNotes } from "../lib/release/render";
import { release } from "../lib/release/state";

export default defineTool({
  description:
    "Check the customer note lines and internal briefing against release policy and save them as the draft. Fix every reported problem and call again.",
  inputSchema: z.object({
    lines: z.array(
      z.object({
        section: z.enum(SECTIONS),
        changeIds: z.array(z.string()),
        english: z.string(),
        hindi: z.string(),
      }),
    ),
    briefing: z.string().min(1),
  }),
  async execute({ lines, briefing }) {
    const current = release.get();
    if (current.changes.length === 0) throw new Error("Run collect_changes first.");
    const problems = checkDraft(lines, current.changes);
    if (problems.length > 0) return { saved: false as const, problems };

    const customerNotes = renderNotes(lines);
    const draft = { id: draftId(customerNotes, briefing), customerNotes, briefing };
    release.update((r) => ({ ...r, draft }));
    return {
      saved: true as const,
      draftId: draft.id,
      weekOf: current.weekOf,
      customerNotes,
      briefing,
      heldBack: current.changes
        .filter((c) => c.status !== "public" && c.status !== "pro_only")
        .map((c) => ({ id: c.id, title: c.title, status: c.status, reason: c.reason })),
      incompleteSources: current.incompleteSources,
    };
  },
});
