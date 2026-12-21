import test from "node:test";
import assert from "node:assert/strict";
import { normalizeIssueLinks } from "../src/issue-links";

test("normalizes inward and outward Jira links", () => {
  const result = normalizeIssueLinks([
    { type: { name: "Blocks" }, inwardIssue: { key: "APP-2", fields: { summary: "API", status: { name: "Open" } } } },
    { type: { name: "Relates" }, outwardIssue: { key: "APP-3", fields: { summary: "UI", status: { name: "In Progress" } } } }
  ]);
  assert.deepEqual(result, [
    { type: "Blocks", direction: "inward", key: "APP-2", summary: "API", status: "Open" },
    { type: "Relates", direction: "outward", key: "APP-3", summary: "UI", status: "In Progress" }
  ]);
});

test("returns an empty list for absent or malformed data", () => {
  assert.deepEqual(normalizeIssueLinks(undefined), []);
  assert.deepEqual(normalizeIssueLinks("not-an-array"), []);
  assert.deepEqual(normalizeIssueLinks([null, {}, { inwardIssue: {} }]), []);
});

test("uses safe fallbacks for missing optional Jira fields", () => {
  assert.deepEqual(normalizeIssueLinks([{ outwardIssue: { key: "APP-4" } }]), [
    { type: "Related", direction: "outward", key: "APP-4", summary: "Summary unavailable", status: "Unknown" }
  ]);
});
