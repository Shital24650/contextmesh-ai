# ContextMesh AI

**Evidence-grounded coordination intelligence for Atlassian teams.**

ContextMesh AI starts inside Jira and surfaces work-item context that teams may overlook: explicit issue relationships, ownership, status, and source-backed evidence. It helps teams investigate coordination gaps and change impact without pretending that missing metadata proves a failure.

## First MVP milestone

- Forge Jira issue panel.
- Reads the current issue as the installing user.
- Displays issue summary, status, priority, assignee, and explicit Jira issue links.
- Distinguishes recorded evidence from conclusions.
- Makes no automatic Jira changes.

## Architecture

- **Atlassian Forge:** app hosting, identity, and permission boundary.
- **Jira REST API:** authorized issue and relationship context.
- **Deterministic analysis:** planned typed-relationship validation and candidate-gap detection.
- **AI explanation:** planned only after source evidence is assembled; model output will not create facts or execute actions.
- **Human approval:** required before any future write operation.

## Development

Prerequisites: Node.js 20+, npm, and the Atlassian Forge CLI.

```bash
npm install
npm run build
forge lint
forge register
```

After registration, replace the placeholder `app.id` in `manifest.yml` with the generated Forge app ID, then:

```bash
forge deploy
forge install
```

Choose your Jira site and grant the requested read scopes. The issue panel appears on Jira issue pages.

## Current limitations

This is the first integration milestone, not the complete ContextMesh vision. It does not yet ingest Confluence decisions, infer dependencies, score risks, or use an LLM. A missing issue link is not treated as proof of a coordination failure.

## Planned milestones

1. Jira issue context and explicit links.
2. Typed context graph with provenance.
3. Deterministic candidate-gap and change-impact checks.
4. Evidence-grounded explanations.
5. Human-reviewed Jira actions and audit history.
6. Scenario-based evaluation with published precision and false-positive results.

## Security principles

- Read Jira data as the current user.
- Do not bypass Atlassian permissions.
- Keep source IDs and evidence with every finding.
- Label explicit, inferred, and unverified relationships separately.
- Revalidate authorization before any future write.
- Never execute a recommendation without explicit human approval.
