import { defineTool } from "eve/tools";
import { z } from "zod";
import { releaseWindow } from "../lib/domain/window";
import { loadRegistry } from "../lib/policy/availability";
import { classify } from "../lib/policy/classify";
import { loadChanges } from "../lib/sources";

export default defineTool({
  description:
    'Answer questions such as "did anything change in printing?" or "is e-invoicing live?". Returns recent changes with their live status. Works in any conversation and does not touch the draft.',
  inputSchema: z.object({
    keywords: z.array(z.string()).min(1).describe("e.g. ['print']"),
    days: z.number().int().min(1).max(90).default(30),
  }),
  async execute({ keywords, days }) {
    const found = await loadChanges(releaseWindow(days).since);
    const wanted = keywords.map((k) => k.toLowerCase());
    const matches = classify(found.changes, loadRegistry()).filter((c) => {
      const text = `${c.id} ${c.title} ${c.description} ${c.context.join(" ")}`.toLowerCase();
      return wanted.some((k) => text.includes(k));
    });
    return { matches, days, failures: found.failures };
  },
});
