import { dataSource } from "../config/env";
import type { RawChange, SourceResult } from "../domain/types";
import { fixturePRs, fixtureThreads, fixtureTickets } from "./fixtures";
import { fetchMergedPRs } from "./github";
import { fetchDoneTickets } from "./jira";
import { mergeSources } from "./merge";
import { fetchProductThreads, type SlackThread } from "./slack";

/** A failed source is reported, never silently treated as "nothing shipped". */
export async function loadChanges(since: Date): Promise<SourceResult> {
  if (dataSource() === "fixtures") {
    return { ...mergeSources(fixtureTickets, fixturePRs, fixtureThreads), failures: [] };
  }
  const failures: SourceResult["failures"] = [];
  const guard = <T>(source: "jira" | "github" | "slack", work: Promise<T[]>): Promise<T[]> =>
    work.catch((error: unknown) => {
      failures.push({ source, error: String(error) });
      return [];
    });
  const [tickets, prs, threads] = await Promise.all([
    guard<RawChange>("jira", fetchDoneTickets(since)),
    guard<RawChange>("github", fetchMergedPRs(since)),
    guard<SlackThread>("slack", fetchProductThreads(since)),
  ]);
  return { ...mergeSources(tickets, prs, threads), failures };
}
