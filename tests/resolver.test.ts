import test from "node:test";
import assert from "node:assert/strict";
import { normalizeIssueLinks } from "../src/issue-links";

test("resolver data contract has a safe empty relationship result when Jira returns no links", () => {
  assert.deepEqual(normalizeIssueLinks([]), []);
});

test("resolver link output never fabricates a target key", () => {
  assert.deepEqual(normalizeIssueLinks([{ type: { name: "Blocks" }, outwardIssue: { fields: { summary: "No key" } } }]), []);
});
