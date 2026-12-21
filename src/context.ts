export function getCurrentIssueKey(context: unknown): string {
  if (!context || typeof context !== "object") {
    throw new Error("The current Jira issue context is unavailable.");
  }
  const extension = (context as { extension?: { issue?: { key?: unknown } } }).extension;
  const issueKey = extension?.issue?.key;
  if (typeof issueKey !== "string" || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
    throw new Error("The current Jira issue context is unavailable.");
  }
  return issueKey;
}
