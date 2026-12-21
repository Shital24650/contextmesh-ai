export interface NormalizedIssueLink {
  type: string;
  direction: "inward" | "outward";
  key: string;
  summary: string;
  status: string;
}

type RawIssueLink = {
  type?: { name?: unknown } | null;
  inwardIssue?: { key?: unknown; fields?: { summary?: unknown; status?: { name?: unknown } } } | null;
  outwardIssue?: { key?: unknown; fields?: { summary?: unknown; status?: { name?: unknown } } } | null;
};

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function normalizeIssueLinks(value: unknown): NormalizedIssueLink[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((candidate): NormalizedIssueLink[] => {
    if (!candidate || typeof candidate !== "object") return [];
    const link = candidate as RawIssueLink;
    const inward = link.inwardIssue;
    const outward = link.outwardIssue;
    const target = inward ?? outward;
    if (!target || typeof target.key !== "string" || !target.key.trim()) return [];
    return [{
      type: text(link.type?.name, "Related"),
      direction: inward ? "inward" : "outward",
      key: target.key.trim(),
      summary: text(target.fields?.summary, "Summary unavailable"),
      status: text(target.fields?.status?.name, "Unknown")
    }];
  });
}
