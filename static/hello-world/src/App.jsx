import React, { useEffect, useState } from 'react';
import { invoke, view } from '@forge/bridge';

export default function App() {
  const [issue, setIssue] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const context = await view.getContext();
        const data = await invoke('getIssueContext', { issueKey: context.extension?.issue?.key });
        if (active) setIssue(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load Jira issue context.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <main className="page"><p className="muted">Loading issue context…</p></main>;
  if (error) return <main className="page"><h2>ContextMesh AI</h2><p className="error">{error}</p><p className="muted">Check that the app has Jira read permissions and has been installed in this site.</p></main>;
  if (!issue) return null;

  return (
    <main className="page">
      <header className="header">
        <div><div className="eyebrow">CONTEXT INTELLIGENCE</div><h2>ContextMesh AI</h2><p className="muted">Coordination context for {issue.key}</p></div>
        <span className="pill">Connected to Jira</span>
      </header>
      <section className="summary">
        <div className="eyebrow">CURRENT WORK ITEM</div>
        <h3>{issue.summary}</h3>
        <div className="facts"><span>{issue.project}</span><span>{issue.status}</span><span>{issue.priority} priority</span><span>{issue.assignee}</span></div>
      </section>
      <section>
        <div className="section-title"><h3>Related work</h3><span className="count">{issue.links.length}</span></div>
        {issue.links.length === 0 ? <p className="muted">No Jira issue links are recorded for this work item.</p> : (
          <ul className="links">{issue.links.map((link, i) => <li key={i}><div><strong>{link.key ?? 'Linked issue'}</strong><span className="muted"> · {link.type}</span><p>{link.summary}</p></div><span className="status">{link.status}</span></li>)}</ul>
        )}
      </section>
      <section className="insight">
        <div className="eyebrow">INITIAL CONTEXT CHECK</div>
        <h3>{issue.links.length ? 'Relationship evidence found' : 'No dependency evidence recorded'}</h3>
        <p>{issue.links.length ? 'This issue has explicit Jira links. ContextMesh will use these source-backed relationships as the starting point for impact analysis.' : 'This issue has no explicit Jira issue links. That is not proof of a coordination gap; it is simply an absence of recorded dependency evidence.'}</p>
        <small>Evidence source: Jira issue {issue.key}. No inferred relationships or automated changes have been made.</small>
      </section>
      <footer>ContextMesh AI · Evidence first · Human approval before action</footer>
    </main>
  );
}
