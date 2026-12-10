export type Source = "jira" | "github" | "slack";

export interface RawChange {
  source: Source;
  /** BILL-1421, PR #882 or slack-<ts> */
  id: string;
  title: string;
  description: string;
  /** Slack discussion or comments that mention this change. */
  context: string[];
}

export type Status =
  | "public"
  | "pro_only"
  | "not_live"
  | "internal"
  | "reverted"
  | "needs_confirmation";

export interface Change extends RawChange {
  status: Status;
  reason: string;
  /** Customers have to look somewhere else or do something. */
  customerMustNotice: boolean;
  /** Words that must never appear in customer notes while this item is blocked. */
  blockedTerms: string[];
}

export interface SourceResult {
  changes: RawChange[];
  /** Recent #product messages that matched no change. */
  otherMessages: string[];
  failures: { source: Source; error: string }[];
}

export const isAnnounceable = (status: Status): boolean =>
  status === "public" || status === "pro_only";
