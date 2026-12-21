# ContextMesh AI

**Research-driven, evidence-grounded coordination intelligence for Atlassian teams.**

ContextMesh is an Atlassian Forge app designed to connect work items, decisions, dependencies and ownership signals. Its current implementation is an early Jira issue-panel milestone plus a deterministic analysis library. It is not yet the complete enterprise platform.

## Research-to-engineering hypotheses

- Socio-Technical Congruence (Cataldo et al., 2008): explicitly model work dependencies and coordination relationships; test whether the graph helps reviewers identify mismatches faster.
- Coordination breakdown research (Cataldo et al., 2013): surface evidence-backed candidate coordination risks; test reviewer usefulness and false-positive rates.
- Issue dependency management (Raatikainen et al., 2021): make typed issue relationships inspectable; test dependency discovery accuracy.
- Timely coordination requirements (Blincoe et al., 2012): evaluate whether change-impact surfacing shortens identification time.
- Longitudinal socio-technical congruence research (2022): do not assume a congruence metric predicts defects; measure it independently.

These are hypotheses, not claims that ContextMesh will reduce defects or delivery time.

## Current implementation

- Forge Jira issue panel using Custom UI (React/Vite) and a resolver.
- Resolver derives the current issue key from Forge invocation context.
- Jira reads use `api.asUser()` and are subject to the invoking user's access.
- Displays issue summary, project, status, priority, assignee, and explicit issue links.
- Typed graph contracts distinguish explicit, inferred, and unverified relationships.
- Deterministic rules cover blocked/unowned work, priority mismatches on recorded dependencies, changed linked decisions, stale linked specifications, and cross-team dependencies with no recorded coordination evidence.
- Cross-team silence is labelled unverified; it is not evidence that communication did not happen.
- Impact traversal is explicit-edge-only and depth-limited (maximum five hops).
- No AI-generated facts, Jira writes, Confluence ingestion, persistent graph store, or live event ingestion yet.

## Architecture and data model

Atlassian sources -> Forge resolvers and permission boundary -> normalized entities and typed relationships -> deterministic detector and bounded impact traversal -> evidence-backed findings -> future human approval and audit workflow.

Core entity types: project, issue, team, person, decision, goal, specification.

Core relationship types: DEPENDS_ON, BLOCKS, IMPLEMENTS_DECISION, REFERENCES_SPEC, OWNED_BY, COORDINATES_WITH. Each relationship carries a confidence label and evidence references. Evidence records retain source kind, source ID, observation timestamp, and optional URL/excerpt.

## Forge permissions and capabilities

The current Jira-only panel requests `read:jira-work` and performs a user-context Jira REST read. It does not request `read:jira-user`, because the current panel does not need broader user profile data. The app does not yet request Confluence scopes. When Confluence ingestion is implemented, request only the relevant scopes (for example `search:confluence` and `read:confluence-content.summary`; use `read:confluence-content.all` only if page bodies are genuinely required). Teamwork Graph is a Preview capability and requires granular object scopes and explicit administrator consent; it is optional, not a first-release dependency.

## Requirements

- Node.js 26 LTS.
- npm.
- Atlassian developer account and Jira Cloud site.
- Forge CLI (included as a development dependency; use `npx forge`).

## Local validation

```bash
npm install
npm run typecheck
npm test
npm run build
npx forge lint
```

Commit the generated `package-lock.json` after the first successful install; then use `npm ci` in reproducible CI runs. GitHub Actions is configured to run typecheck, tests, and the production build on pushes and pull requests.

## Register, deploy and install

1. Authenticate: `npx forge login`.
2. Register this app: `npx forge register`.
3. Ensure Forge writes the generated application ID to `app.id` in `manifest.yml`. The repository currently has no registered app ID; until registration, the manifest is not deployment-ready.
4. Run `npm run build` and `npx forge lint`.
5. Deploy: `npx forge deploy`.
6. Install: `npx forge install` and select the Jira Cloud site.
7. Open an issue in the new Jira issue view and test as a user who can view it. After permission changes, use `npx forge install --upgrade`.

No deployment or live Jira installation is claimed by this repository at this stage.

## Evaluation plan

The controlled detector suite currently defines 20 cases for empty and normal graphs, ownership, status handling, priority alignment/conflicts, team boundaries, coordination records, stale specifications, changed decisions, invalid timestamps, dangling edges, and inferred-edge handling. These are unit scenarios, not a benchmark result.

For competition evaluation, label a separate dataset and measure precision, recall, false-positive rate, evidence coverage, unauthorized-action prevention, and time-to-identification. Compare against manual issue inspection. Do not publish metric values until the evaluation has actually run.

## Roadmap

1. Register and install the Jira app; verify live issue reads.
2. Persist tenant-scoped graph snapshots and findings using Forge storage.
3. Add authorized Confluence decision/specification ingestion.
4. Add change events and bounded impact refresh.
5. Add an approval queue, action allowlist, permission revalidation, and immutable audit records.
6. Add Rovo explanations only after evidence retrieval and deterministic checks work.
7. Evaluate against labelled scenarios and publish measured results.

## Security principles

- Never bypass Atlassian permissions.
- Do not treat missing metadata as proof of a coordination failure.
- Preserve source IDs and provenance for every relationship and finding.
- Keep tenant data isolated; do not persist customer data in process globals.
- AI may explain evidence but cannot create entities or relationships.
- Revalidate permissions immediately before any future write.
- A rejected action must never execute.
