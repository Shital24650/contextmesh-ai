import type { ContextGraph, CoordinationFinding, ContextEntity, ContextRelationship } from "./domain";

const byId = (entities: ContextEntity[]) => new Map(entities.map((entity) => [entity.id, entity]));
const validDate = (value?: string) => value ? Date.parse(value) : Number.NaN;

export function detectCoordinationGaps(graph: ContextGraph): CoordinationFinding[] {
  const entities = byId(graph.entities);
  const findings: CoordinationFinding[] = [];
  const add = (finding: CoordinationFinding) => findings.push(finding);

  for (const relation of graph.relationships) {
    const from = entities.get(relation.fromId);
    const to = entities.get(relation.toId);
    if (!from || !to) continue;

    if (relation.kind === "DEPENDS_ON" && from.priority !== undefined && to.priority !== undefined && from.priority !== to.priority) {
      add({
        id: `priority:${relation.id}`, rule: "priority-conflict", severity: "medium",
        confidence: relation.confidence, title: "Dependency priority mismatch",
        explanation: `${from.id} depends on ${to.id}, but their recorded priorities differ.`,
        entityIds: [from.id, to.id], evidence: relation.evidence,
        recommendedAction: "Review the relative priorities with both work owners."
      });
    }

    if (relation.kind === "REFERENCES_SPEC" && from.updatedAt && to.updatedAt) {
      const issueTime = validDate(from.updatedAt);
      const specTime = validDate(to.updatedAt);
      if (Number.isFinite(issueTime) && Number.isFinite(specTime) && specTime > issueTime) {
        add({
          id: `stale-spec:${relation.id}`, rule: "stale-specification", severity: "medium",
          confidence: relation.confidence, title: "Referenced specification changed after the issue",
          explanation: `The referenced specification ${to.id} was updated after ${from.id}; verify that the work still reflects the latest specification.`,
          entityIds: [from.id, to.id], evidence: [...relation.evidence, from.source, to.source],
          recommendedAction: "Review the changed specification and update the issue's implementation notes if needed."
        });
      }
    }

    if (relation.kind === "IMPLEMENTS_DECISION" && from.updatedAt && to.updatedAt) {
      const taskTime = validDate(from.updatedAt);
      const decisionTime = validDate(to.updatedAt);
      if (Number.isFinite(taskTime) && Number.isFinite(decisionTime) && decisionTime > taskTime) {
        add({
          id: `decision-change:${relation.id}`, rule: "changed-decision", severity: "high",
          confidence: relation.confidence, title: "Decision changed after linked work was updated",
          explanation: `Decision ${to.id} is newer than linked work ${from.id}. Its impact has not been verified.`,
          entityIds: [from.id, to.id], evidence: [...relation.evidence, from.source, to.source],
          recommendedAction: "Ask the work owner to review the decision change and confirm whether implementation must change."
        });
      }
    }

    if (relation.kind === "DEPENDS_ON" && from.teamId && to.teamId && from.teamId !== to.teamId) {
      const acknowledged = graph.coordinationRecords.some((record) => record.relationshipId === relation.id);
      if (!acknowledged) {
        add({
          id: `coordination:${relation.id}`, rule: "cross-team-coordination", severity: "low",
          confidence: "unverified", title: "Cross-team dependency has no recorded coordination evidence",
          explanation: `The dependency connects different teams, but ContextMesh found no linked acknowledgement, review, or handoff record. This does not prove that coordination did not happen.`,
          entityIds: [from.id, to.id], evidence: relation.evidence,
          recommendedAction: "Confirm whether the dependency has been communicated and record the agreed handoff if appropriate."
        });
      }
    }
  }

  for (const entity of graph.entities) {
    if (entity.type === "issue" && entity.status?.toLowerCase() === "blocked" && !entity.ownerId) {
      add({
        id: `blocked-unowned:${entity.id}`, rule: "blocked-unowned", severity: "medium",
        confidence: "explicit", title: "Blocked issue has no recorded owner",
        explanation: `${entity.id} is marked blocked and has no assignee recorded in the retrieved issue data.`,
        entityIds: [entity.id], evidence: [entity.source],
        recommendedAction: "Confirm the responsible owner and update the Jira assignee if appropriate."
      });
    }
  }

  // Missing dependencies are never inferred from silence. This detector only reports
  // a missing edge when a trusted upstream source explicitly declares a required target.
  // That source schema is not ingested by the current Jira-only MVP, so no finding is emitted.
  return findings;
}

export function traverseImpact(graph: ContextGraph, startId: string, maxDepth = 2): string[] {
  const depthLimit = Math.max(0, Math.min(5, Math.floor(maxDepth)));
  const visited = new Set<string>([startId]);
  let frontier = [startId];
  for (let depth = 0; depth < depthLimit; depth += 1) {
    const next: string[] = [];
    for (const current of frontier) {
      for (const edge of graph.relationships) {
        if (edge.confidence !== "explicit" || edge.fromId !== current) continue;
        if (!visited.has(edge.toId)) {
          visited.add(edge.toId);
          next.push(edge.toId);
        }
      }
    }
    frontier = next;
    if (!frontier.length) break;
  }
  visited.delete(startId);
  return [...visited];
}
