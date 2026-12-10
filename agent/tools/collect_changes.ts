import { defineTool } from "eve/tools";
import { z } from "zod";
import { lookbackDays } from "../lib/config/env";
import { releaseWindow } from "../lib/domain/window";
import { loadRegistry } from "../lib/policy/availability";
import { classify } from "../lib/policy/classify";
import { release } from "../lib/release/state";
import { loadChanges } from "../lib/sources";

export default defineTool({
  description:
    "Collect this week's changes from Jira, GitHub and Slack, already classified by release policy. Call once at the start of a release.",
  inputSchema: z.object({}),
  async execute() {
    const { since, weekOf } = releaseWindow(lookbackDays());
    const found = await loadChanges(since);
    const changes = classify(found.changes, loadRegistry());
    const incompleteSources = found.failures.map((f) => f.source);
    release.update((r) => ({ ...r, weekOf, changes, incompleteSources, draft: null }));
    return { weekOf, changes, otherSlackMessages: found.otherMessages, failures: found.failures };
  },
});
