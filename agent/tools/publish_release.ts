import { defineTool } from "eve/tools";
import { z } from "zod";
import { approverOnly } from "../lib/auth/approvers";
import { sendToCustomers } from "../lib/delivery/customers";
import { release } from "../lib/release/state";

const input = z.object({ draftId: z.string() });

export default defineTool({
  description:
    "Publish the saved draft to customers. Irreversible. Call only when a person asks to publish.",
  inputSchema: input,
  approval: approverOnly<z.infer<typeof input>>(
    ({ draftId }) => `Publish draft ${draftId} (shown above) to all customers?`,
  ),
  async execute({ draftId }) {
    const { draft, briefedDraftId, publishedDraftId, weekOf } = release.get();
    if (!draft || draft.id !== draftId) {
      throw new Error("That draft is out of date. Show the current draft and ask again.");
    }
    if (publishedDraftId === draftId) return { result: "already_published" as const };
    if (briefedDraftId !== draftId) {
      throw new Error("Support and sales have not been briefed on this draft. Call brief_teams first.");
    }
    const result = await sendToCustomers(weekOf, draft.customerNotes, `release-${weekOf}-${draftId}`);
    if (result === "sent") release.update((r) => ({ ...r, publishedDraftId: draftId }));
    return { result, note: result === "dry_run" ? "CUSTOMER_WEBHOOK_URL is not set; nothing was sent." : "" };
  },
});
