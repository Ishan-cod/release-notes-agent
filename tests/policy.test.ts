import { describe, expect, it } from "vitest";
import { releaseWindow } from "../agent/lib/domain/window";
import { loadRegistry } from "../agent/lib/policy/availability";
import { classify } from "../agent/lib/policy/classify";
import { checkDraft, type NoteLine } from "../agent/lib/policy/guardrails";
import { draftId, renderNotes } from "../agent/lib/release/render";
import { fixturePRs, fixtureThreads, fixtureTickets } from "../agent/lib/sources/fixtures";
import { adfToText } from "../agent/lib/sources/jira";
import { mergeSources } from "../agent/lib/sources/merge";

const merged = mergeSources(fixtureTickets, fixturePRs, fixtureThreads);
const changes = classify(merged.changes, loadRegistry());
const status = Object.fromEntries(changes.map((c) => [c.id, c.status]));

const line = (section: NoteLine["section"], id: string, english: string, hindi = "ठीक है"): NoteLine =>
  ({ section, changeIds: [id], english, hindi });

const good = [
  line("new", "BILL-1421", "New on the Pro plan: make GST e-invoices in the app.", "Pro plan में नया: e-invoice"),
  line("moved", "BILL-1433", "On your phone, Print is now in the ⋮ menu on the invoice."),
  line("fixed", "PR #882", "Totals on bills with several taxes are now rounded correctly."),
];

describe("classification of the problem's test data", () => {
  it("gets every item right", () => {
    expect(status).toEqual({
      "BILL-1421": "pro_only",
      "BILL-1433": "public",
      "BILL-1440": "internal",
      "BILL-1398": "not_live",
      "PR #882": "public",
      "PR #890": "reverted",
      "slack-1.0002": "needs_confirmation",
    });
  });

  it("finds Pro-only from the Slack thread even if the registry says all", () => {
    const result = classify(merged.changes, { "BILL-1421": { scope: "all" } });
    expect(result.find((c) => c.id === "BILL-1421")?.status).toBe("pro_only");
  });

  it("never announces a change that nothing confirms is live", () => {
    expect(classify(merged.changes, {}).filter((c) => c.status === "public")).toEqual([]);
  });

  it("blocks the original ticket when it is reverted", () => {
    const result = classify(
      [{ source: "jira", id: "BILL-1427", title: "Stock alerts", description: "", context: [] }, ...fixturePRs],
      { "BILL-1427": { scope: "all" } },
    );
    expect(result[0]!.status).toBe("reverted");
  });
});

describe("guardrails", () => {
  it("passes a correct draft", () => expect(checkDraft(good, changes)).toEqual([]));

  it.each([
    ["an internal refactor", line("new", "BILL-1440", "A faster system.")],
    ["a beta feature", line("fixed", "PR #882", "Reports now work in Hindi.")],
    ["a reverted feature", line("fixed", "PR #882", "Stock alerts are improved.")],
    ["an unconfirmed Slack item", line("new", "slack-1.0002", "Tally export now has CSV.")],
    ["an invented change", line("new", "BILL-9999", "Dark mode.")],
  ])("rejects %s", (_name, bad) => {
    expect(checkDraft([...good, bad], changes).length).toBeGreaterThan(0);
  });

  it("requires the Pro label and the moved button", () => {
    const problems = checkDraft([line("new", "BILL-1421", "Make e-invoices.")], changes);
    expect(problems.join(" ")).toMatch(/Pro/);
    expect(problems.join(" ")).toMatch(/BILL-1433/);
  });
});

describe("helpers", () => {
  it("looks back a full week from a Thursday run", () => {
    const { since, weekOf } = releaseWindow(7, new Date("2026-12-10T13:00:00Z"));
    expect(since.toISOString()).toBe("2026-12-03T13:00:00.000Z");
    expect(weekOf).toBe("2026-12-10");
  });
  it("reads Jira rich-text descriptions", () => {
    expect(adfToText({ type: "doc", content: [{ content: [{ text: "beta" }] }] })).toBe("beta");
  });
  it("changes the draft id when the text changes", () => {
    expect(draftId(renderNotes(good), "a")).not.toBe(draftId(renderNotes(good), "b"));
  });
});
