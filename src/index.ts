import Resolver from "@forge/resolver";
import api, { route } from "@forge/api";
import { normalizeIssueLinks } from "./issue-links";

const resolver = new Resolver();

resolver.define("getIssueContext", async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  if (typeof issueKey !== "string" || !/^[A-Z][A-Z0-9_]*-\\d+$/.test(issueKey)) {
    throw new Error("The current Jira issue context is unavailable.");
  }

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,status,assignee,priority,issuelinks,project,updated`,
    { headers: { Accept: "application/json" } }
  );

  if (!response.ok) {
    throw new Error(`Unable to read ${issueKey} from Jira (HTTP ${response.status}). Check your Jira access and app permissions.`);
  }

  const issue = await response.json();
  const fields = issue.fields ?? {};
  return {
    key: issue.key,
    summary: typeof fields.summary === "string" ? fields.summary : "Summary unavailable",
    project: fields.project?.name ?? "Project unavailable",
    status: fields.status?.name ?? "Unknown",
    priority: fields.priority?.name ?? "Unspecified",
    assignee: fields.assignee?.displayName ?? "Unassigned",
    updated: fields.updated ?? null,
    links: normalizeIssueLinks(fields.issuelinks)
  };
});

export const handler = resolver.getDefinitions();
