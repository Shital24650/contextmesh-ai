# ContextMesh AI

**Evidence-grounded coordination intelligence for Atlassian teams.**

ContextMesh AI is an Atlassian Forge app beginning with a Jira issue panel. The current milestone reads the open issue and explicitly recorded Jira issue links using the signed-in user's Jira permissions.

## Current implementation

- Forge jira:issuePanel module with a Custom UI (React/Vite) resource.
- Resolver derives the issue key from Forge invocation context; the browser cannot choose an arbitrary issue key.
- Jira REST reads use api.asUser(), subject to the current user's access.
- Displays summary, project, status, priority, assignee, and normalized inward/outward issue links.
- Includes loading, error, no-context, and no-links states.
- No Jira write operations, generated findings, or inferred dependencies.

## Requirements

- Node.js 26 LTS (Forge runtime configured as nodejs26.x).
- npm.
- Atlassian developer account and Jira Cloud site.
- Forge CLI (included as a development dependency; use npx forge).

## Local setup and validation

Run from the repository root:

```bash
npm install
npm run typecheck
npm test
npm run build
npx forge lint
```

Commit the generated package-lock.json after npm install; thereafter use npm ci for reproducible installs.

## Register and deploy

1. Authenticate: `npx forge login`
2. Register this existing app: `npx forge register`
3. Add the generated app ID under app.id in manifest.yml. Do not use a placeholder ID.
4. Run `npm run build` and `npx forge lint`.
5. Deploy: `npx forge deploy`
6. Install on the Jira site: `npx forge install`
7. Open a Jira issue and verify the panel as a user who can view it. After scope or manifest changes, run `npx forge install --upgrade`.

The app requests only read:jira-work. Jira issue access is additionally constrained by the invoking user's Jira permissions. Deployment and live Jira integration must be verified against an actual Atlassian site; they are not asserted by this repository alone.

## Next milestones

1. Typed organizational context graph with source IDs and provenance.
2. Deterministic candidate-gap and change-impact checks.
3. Evidence-grounded explanations distinguishing explicit, inferred, and unverified relationships.
4. Human-reviewed Jira actions with permission revalidation and audit history.
5. Scenario-based evaluation with published precision and false-positive results.

## Product and security principles

- Missing metadata is not proof of a coordination failure.
- Never invent Jira issues, decisions, dependencies, or customer data.
- Preserve source IDs and evidence for every future finding.
- Revalidate authorization before any future write operation.
- Never execute a recommendation without explicit human approval.
