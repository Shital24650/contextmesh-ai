import test from "node:test";
import assert from "node:assert/strict";
import { getCurrentIssueKey } from "../src/context";

test("accepts the issue key supplied by Forge invocation context", () => {
  assert.equal(getCurrentIssueKey({ extension: { issue: { key: "CTX-42" } } }), "CTX-42");
});

test("rejects missing, malformed, or client-independent context", () => {
  assert.throws(() => getCurrentIssueKey(undefined), /context is unavailable/);
  assert.throws(() => getCurrentIssueKey({ extension: { issue: {} } }), /context is unavailable/);
  assert.throws(() => getCurrentIssueKey({ extension: { issue: { key: "ctx-42" } } }), /context is unavailable/);
});
