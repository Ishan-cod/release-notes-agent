import { optionalEnv, requireEnv } from "../config/env";
import type { RawChange } from "../domain/types";
import { getJson } from "./http";

interface Pull {
  number: number;
  title: string;
  body: string | null;
  merged_at: string | null;
  updated_at: string;
}

export async function fetchMergedPRs(since: Date): Promise<RawChange[]> {
  const repo = requireEnv("GITHUB_REPO");
  const base = optionalEnv("GITHUB_BASE_BRANCH") ?? "main";
  const headers = {
    Authorization: `Bearer ${requireEnv("GITHUB_TOKEN")}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const changes: RawChange[] = [];
  for (let page = 1; page <= 20; page++) {
    const pulls = await getJson<Pull[]>(
      `https://api.github.com/repos/${repo}/pulls?state=closed&base=${encodeURIComponent(base)}` +
        `&sort=updated&direction=desc&per_page=100&page=${page}`,
      { headers },
      "GitHub",
    );
    for (const pr of pulls) {
      if (!pr.merged_at || new Date(pr.merged_at) < since) continue;
      changes.push({
        source: "github",
        id: `PR #${pr.number}`,
        title: pr.title,
        description: pr.body ?? "",
        context: [],
      });
    }
    const last = pulls.at(-1);
    if (pulls.length < 100 || !last || new Date(last.updated_at) < since) break;
  }
  return changes;
}
