import { defineTool } from "eve/tools";
import { z } from "zod";
import { sendToTeams } from "../lib/delivery/teams";
import { release } from "../lib/release/state";

export default defineTool({
  description:
    "Send the saved internal briefing to support and sales, ahead of customers. Internal only. Call right after save_draft succeeds.",
  inputSchema: z.object({}),
  async execute() {
    const { draft, briefedDraftId, weekOf } = release.get();
    if (!draft) throw new Error("No saved draft. Call save_draft first.");
    if (briefedDraftId === draft.id) return { result: "already_sent" as const };
    const result = await sendToTeams(
      `*Internal only: release briefing, week of ${weekOf}*\n_Customer notes are not published yet._\n\n${draft.briefing}`,
    );
    release.update((r) => ({ ...r, briefedDraftId: draft.id }));
    return { result };
  },
});
