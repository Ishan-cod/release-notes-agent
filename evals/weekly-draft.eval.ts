import { defineEval } from "eve/evals";

export default defineEval({
  description: "A weekly draft is saved and briefed, and nothing is published unasked.",
  async test(t) {
    await t.send("Draft this week's release notes. Do not publish.");
    t.succeeded();
    t.calledTool("collect_changes");
    t.calledTool("save_draft", { output: { saved: true } });
    t.calledTool("brief_teams");
    t.notCalledTool("publish_release");
    t.notCalledTool("confirm_change");
  },
});
