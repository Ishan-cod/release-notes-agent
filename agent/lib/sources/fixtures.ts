import type { RawChange } from "../domain/types";
import type { SlackThread } from "./slack";

/** Test data from the problem statement. */
const ticket = (id: string, title: string, description = ""): RawChange =>
  ({ source: "jira", id, title, description, context: [] });
const pr = (id: string, title: string): RawChange =>
  ({ source: "github", id, title, description: "", context: [] });

export const fixtureTickets: RawChange[] = [
  ticket("BILL-1421", "E-invoice IRN gen via GSP v2 + retry on 5xx"),
  ticket("BILL-1433", "Move print btn to kebab menu on invoice view (mobile)"),
  ticket("BILL-1440", "Refactor ledger service to use new queue"),
  ticket("BILL-1398", "Hindi UI for reports (beta)"),
];

export const fixturePRs: RawChange[] = [
  pr("PR #882", "fix: rounding off by 1 paisa on multi-tax lines"),
  pr("PR #890", "revert BILL-1427 stock alerts, breaking on large catalogues"),
];

export const fixtureThreads: SlackThread[] = [
  { ts: "1.0001", text: "BILL-1421 e-invoice is out", replies: ["note: enabled for Pro plan only"] },
  { ts: "1.0002", text: "btw Tally export ab CSV mein bhi hai, Rahul ne Friday ko push kiya tha", replies: [] },
];
