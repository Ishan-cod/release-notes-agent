import { defineState } from "eve/context";
import type { Change } from "../domain/types";

export interface Draft {
  id: string;
  customerNotes: string;
  briefing: string;
}

export interface Release {
  weekOf: string;
  changes: Change[];
  incompleteSources: string[];
  draft: Draft | null;
  briefedDraftId: string | null;
  publishedDraftId: string | null;
}

/** Per-session. A Slack thread is one session, so the review thread keeps its draft. */
export const release = defineState<Release>("release-notes.release", () => ({
  weekOf: "",
  changes: [],
  incompleteSources: [],
  draft: null,
  briefedDraftId: null,
  publishedDraftId: null,
}));
