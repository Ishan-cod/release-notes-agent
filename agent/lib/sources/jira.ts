import { optionalEnv, requireEnv } from "../config/env";
import type { RawChange } from "../domain/types";
import { getJson } from "./http";

interface JiraPage {
  issues?: { key: string; fields: { summary: string; description?: unknown; labels?: string[] } }[];
  nextPageToken?: string;
}

/** Jira Cloud v3 returns descriptions as Atlassian Document Format, not strings. */
export function adfToText(node: unknown): string {
  if (!node || typeof node !== "object") return typeof node === "string" ? node : "";
  const { text, content } = node as { text?: string; content?: unknown[] };
  return [text ?? "", ...(content ?? []).map(adfToText)].filter(Boolean).join(" ");
}

export async function fetchDoneTickets(since: Date): Promise<RawChange[]> {
  const base = requireEnv("JIRA_BASE_URL").replace(/\/$/, "");
  const auth = Buffer.from(`${requireEnv("JIRA_EMAIL")}:${requireEnv("JIRA_API_TOKEN")}`);
  const project = optionalEnv("JIRA_PROJECT_KEY");
  const jql = [
    project ? `project = "${project}"` : undefined,
    "statusCategory = Done",
    `statusCategoryChangedDate >= "${since.toISOString().slice(0, 10)}"`,
  ].filter(Boolean).join(" AND ");

  const changes: RawChange[] = [];
  let nextPageToken: string | undefined;
  do {
    const page = await getJson<JiraPage>(
      `${base}/rest/api/3/search/jql`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth.toString("base64")}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jql,
          fields: ["summary", "description", "labels"],
          maxResults: 100,
          nextPageToken,
        }),
      },
      "Jira",
    );
    for (const issue of page.issues ?? []) {
      changes.push({
        source: "jira",
        id: issue.key,
        title: issue.fields.summary,
        description: [adfToText(issue.fields.description), ...(issue.fields.labels ?? [])].join(" ").trim(),
        context: [],
      });
    }
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);
  return changes;
}
