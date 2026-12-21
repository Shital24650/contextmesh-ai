export type EvidenceKind = "jira-issue" | "jira-link" | "confluence-page" | "project-metadata" | "coordination-record";
export type RelationshipKind = "DEPENDS_ON" | "BLOCKS" | "IMPLEMENTS_DECISION" | "REFERENCES_SPEC" | "OWNED_BY" | "COORDINATES_WITH";
export type RelationshipConfidence = "explicit" | "inferred" | "unverified";

export interface EvidenceRef {
  kind: EvidenceKind;
  sourceId: string;
  url?: string;
  observedAt: string;
  excerpt?: string;
}
export interface ContextEntity {
  id: string;
  type: "project" | "issue" | "team" | "person" | "decision" | "goal" | "specification";
  title: string;
  source: EvidenceRef;
  updatedAt?: string;
  status?: string;
  priority?: number;
  ownerId?: string;
  teamId?: string;
}
export interface ContextRelationship {
  id: string;
  fromId: string;
  toId: string;
  kind: RelationshipKind;
  confidence: RelationshipConfidence;
  evidence: EvidenceRef[];
}
export interface CoordinationRecord {
  id: string;
  relationshipId: string;
  kind: "acknowledgement" | "review" | "handoff";
  actorId: string;
  occurredAt: string;
  evidence: EvidenceRef;
}
export interface ContextGraph {
  entities: ContextEntity[];
  relationships: ContextRelationship[];
  coordinationRecords: CoordinationRecord[];
}
export interface CoordinationFinding {
  id: string;
  rule: "missing-dependency" | "changed-decision" | "priority-conflict" | "stale-specification" | "blocked-unowned" | "cross-team-coordination";
  severity: "low" | "medium" | "high";
  confidence: "explicit" | "inferred" | "unverified";
  title: string;
  explanation: string;
  entityIds: string[];
  evidence: EvidenceRef[];
  recommendedAction: string;
}
