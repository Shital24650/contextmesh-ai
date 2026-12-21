import test from "node:test";
import assert from "node:assert/strict";
import { detectCoordinationGaps, traverseImpact } from "../src/detector";
import type { ContextEntity, ContextGraph } from "../src/domain";

const evidence = { kind: "jira-issue" as const, sourceId: "JIRA-1", observedAt: "2026-12-20T10:00:00Z" };
const issue = (id: string, patch: Partial<ContextEntity> = {}): ContextEntity => ({
  id, type: "issue", title: id, source: { ...evidence, sourceId: id }, ...patch
});
const empty = (entities: ContextEntity[] = []): ContextGraph => ({ entities, relationships: [], coordinationRecords: [] });

test("20 controlled detector scenarios", async (t) => {
  const scenarios: Array<{ name: string; graph: ContextGraph; expected: string[] }> = [
    { name: "empty graph", graph: empty(), expected: [] },
    { name: "normal open issue", graph: empty([issue("A-1", { status: "Open", ownerId: "u1" })]), expected: [] },
    { name: "blocked with owner", graph: empty([issue("A-1", { status: "Blocked", ownerId: "u1" })]), expected: [] },
    { name: "blocked without owner", graph: empty([issue("A-1", { status: "Blocked" })]), expected: ["blocked-unowned"] },
    { name: "status casing", graph: empty([issue("A-1", { status: "blocked" })]), expected: ["blocked-unowned"] },
    { name: "unassigned but not blocked", graph: empty([issue("A-1", { status: "In Progress" })]), expected: [] },
    { name: "missing status", graph: empty([issue("A-1")]), expected: [] },
    { name: "priority equal", graph: { ...empty([issue("A-1", { priority: 2 }), issue("A-2", { priority: 2 })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }] }, expected: [] },
    { name: "priority mismatch", graph: { ...empty([issue("A-1", { priority: 1 }), issue("A-2", { priority: 3 })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }] }, expected: ["priority-conflict"] },
    { name: "unknown priority", graph: { ...empty([issue("A-1"), issue("A-2", { priority: 3 })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }] }, expected: [] },
    { name: "same-team dependency", graph: { ...empty([issue("A-1", { teamId: "x" }), issue("A-2", { teamId: "x" })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }] }, expected: [] },
    { name: "cross-team no coordination evidence", graph: { ...empty([issue("A-1", { teamId: "x" }), issue("A-2", { teamId: "y" })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }] }, expected: ["cross-team-coordination"] },
    { name: "cross-team with handoff", graph: { ...empty([issue("A-1", { teamId: "x" }), issue("A-2", { teamId: "y" })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }], coordinationRecords: [{ id: "c", relationshipId: "r", kind: "handoff", actorId: "u", occurredAt: "2026-12-20T10:00:00Z", evidence }] }, expected: [] },
    { name: "spec older than issue", graph: { ...empty([issue("A-1", { updatedAt: "2026-12-21T10:00:00Z" }), { ...issue("SPEC-1"), id: "SPEC-1", type: "specification", updatedAt: "2026-12-20T10:00:00Z" }]), relationships: [{ id: "r", fromId: "A-1", toId: "SPEC-1", kind: "REFERENCES_SPEC", confidence: "explicit", evidence: [evidence] }] }, expected: [] },
    { name: "spec newer than issue", graph: { ...empty([issue("A-1", { updatedAt: "2026-12-20T10:00:00Z" }), { ...issue("SPEC-1"), id: "SPEC-1", type: "specification", updatedAt: "2026-12-21T10:00:00Z" }]), relationships: [{ id: "r", fromId: "A-1", toId: "SPEC-1", kind: "REFERENCES_SPEC", confidence: "explicit", evidence: [evidence] }] }, expected: ["stale-specification"] },
    { name: "decision newer than task", graph: { ...empty([issue("A-1", { updatedAt: "2026-12-20T10:00:00Z" }), { ...issue("D-1"), id: "D-1", type: "decision", updatedAt: "2026-12-21T10:00:00Z" }]), relationships: [{ id: "r", fromId: "A-1", toId: "D-1", kind: "IMPLEMENTS_DECISION", confidence: "explicit", evidence: [evidence] }] }, expected: ["changed-decision"] },
    { name: "invalid dates do not trigger", graph: { ...empty([issue("A-1", { updatedAt: "bad" }), { ...issue("S-1"), id: "S-1", type: "specification", updatedAt: "bad" }]), relationships: [{ id: "r", fromId: "A-1", toId: "S-1", kind: "REFERENCES_SPEC", confidence: "explicit", evidence: [evidence] }] }, expected: [] },
    { name: "dangling relationship ignored", graph: { ...empty([issue("A-1")]), relationships: [{ id: "r", fromId: "A-1", toId: "MISSING", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] }] }, expected: [] },
    { name: "no inferred missing dependency", graph: empty([issue("A-1"), issue("A-2")]), expected: [] },
    { name: "inferred relation retained as lower confidence", graph: { ...empty([issue("A-1", { teamId: "x" }), issue("A-2", { teamId: "y" })]), relationships: [{ id: "r", fromId: "A-1", toId: "A-2", kind: "DEPENDS_ON", confidence: "inferred", evidence: [evidence] }] }, expected: ["cross-team-coordination"] }
  ];
  assert.equal(scenarios.length, 20);
  for (const scenario of scenarios) {
    await t.test(scenario.name, () => {
      const actual = detectCoordinationGaps(scenario.graph).map((finding) => finding.rule);
      assert.deepEqual(actual.sort(), scenario.expected.sort());
    });
  }
});

test("impact traversal is explicit-only and depth limited", () => {
  const graph: ContextGraph = { ...empty(), relationships: [
    { id: "1", fromId: "A", toId: "B", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] },
    { id: "2", fromId: "B", toId: "C", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] },
    { id: "3", fromId: "C", toId: "D", kind: "DEPENDS_ON", confidence: "explicit", evidence: [evidence] },
    { id: "4", fromId: "A", toId: "X", kind: "DEPENDS_ON", confidence: "inferred", evidence: [evidence] }
  ] };
  assert.deepEqual(traverseImpact(graph, "A", 2).sort(), ["B", "C"]);
});
