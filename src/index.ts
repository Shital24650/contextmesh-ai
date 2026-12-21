import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

resolver.define('getIssueContext', async ({ payload, context }) => {
  const issueKey = payload?.issueKey ?? context.extension?.issue?.key;
  if (!issueKey || typeof issueKey !== 'string') {
    throw new Error('A valid Jira issue key is required.');
  }

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,status,assignee,priority,issuelinks,project,updated`,
    { headers: { Accept: 'application/json' } }
  );

  if (!response.ok) {
    throw new Error(`Jira returned ${response.status} while loading ${issueKey}.`);
  }

  const issue = await response.json();
  const fields = issue.fields ?? {};
  const links = (fields.issuelinks ?? []).map((link: any) => ({
    type: link.type?.name ?? 'Related',
    direction: link.inwardIssue ? 'inward' : 'outward',
    key: link.inwardIssue?.key ?? link.outwardIssue?.key ?? null,
    summary: link.inwardIssue?.fields?.summary ?? link.outwardIssue?.fields?.summary ?? '',
    status: link.inwardIssue?.fields?.status?.name ?? link.outwardIssue?.fields?.status?.name ?? 'Unknown'
  }));

  return {
    key: issue.key,
    summary: fields.summary ?? '',
    project: fields.project?.name ?? '',
    status: fields.status?.name ?? 'Unknown',
    priority: fields.priority?.name ?? 'Unspecified',
    assignee: fields.assignee?.displayName ?? 'Unassigned',
    updated: fields.updated ?? null,
    links
  };
});

export const handler = resolver.getDefinitions();
