import { defineTool } from "eve/tools";
import { z } from "zod";
import { approverOnly } from "../lib/auth/approvers";
import { release } from "../lib/release/state";

const input = z.object({
  changeId: z.string(),
  liveFor: z.enum(["public", "pro_only"]),
});

export default defineTool({
  description:
    "Mark a needs_confirmation change as live, only when a person in this conversation says it is. Never call this on your own judgement.",
  inputSchema: input,
  approval: approverOnly<z.infer<typeof input>>(
    ({ changeId, liveFor }) => `Confirm ${changeId} is live (${liveFor}) and may be announced?`,
  ),
  async execute({ changeId, liveFor }) {
    const change = release.get().changes.find((c) => c.id === changeId);
    if (!change) throw new Error(`Unknown change ${changeId}. Run collect_changes first.`);
    if (change.status !== "needs_confirmation") {
      throw new Error(`${changeId} is ${change.status}; only needs_confirmation items can be confirmed.`);
    }
    release.update((r) => ({
      ...r,
      draft: null,
      changes: r.changes.map((c) =>
        c.id === changeId ? { ...c, status: liveFor, reason: "Confirmed by a release approver." } : c,
      ),
    }));
    return { changeId, status: liveFor, next: "Write the notes again and call save_draft." };
  },
});
