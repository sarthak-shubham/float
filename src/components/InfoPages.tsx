export function HelpPage() {
  return (
    <main className="info-page">
      <h1 className="info-title">Help</h1>
      <p className="info-lead">
        Float evaluates any GitHub repository directly from your browser using
        GitHub&apos;s GraphQL API.
      </p>

      <div className="info-card">
        <h3>How to get a GitHub Personal Access Token</h3>
        <ol>
          <li>
            Open{" "}
            <a
              href="https://github.com/settings/tokens?type=beta"
              target="_blank"
              rel="noreferrer"
              className="issue-link"
            >
              GitHub Fine-grained Personal Access Tokens
            </a>{" "}
            and click <strong>Generate new token</strong>.
          </li>
          <li>Give it a name and set an expiration date.</li>
          <li>
            For public repositories, keep <strong>Public Repositories (read-only)</strong>{" "}
            selected — no extra permissions are needed. For private repos, grant{" "}
            <strong>Metadata</strong>, <strong>Issues</strong>, and{" "}
            <strong>Pull requests</strong> read access.
          </li>
          <li>Copy the generated token and paste it when Float prompts you.</li>
        </ol>
      </div>

      <div className="info-card">
        <h3>How metrics are calculated</h3>
        <ul>
          <li>
            <strong>Human vs. Bot:</strong> Automated accounts (such as
            Dependabot, Renovate, and GitHub Actions) are separated from human
            metrics.
          </li>
          <li>
            <strong>Team vs. Outside:</strong> Authors with <code>OWNER</code>,{" "}
            <code>MEMBER</code>, or <code>COLLABORATOR</code> associations count
            as team; all other human authors count as outside contributors.
          </li>
          <li>
            <strong>Unclaimed issues:</strong> Open human issues with no
            assignees, no linked closing PRs, and no non-actionable labels
            (such as <code>duplicate</code>, <code>wontfix</code>, or{" "}
            <code>stale</code>).
          </li>
        </ul>
      </div>
    </main>
  );
}

export function TermsPage() {
  return (
    <main className="info-page">
      <h1 className="info-title">Terms and Conditions</h1>
      <p className="info-lead">
        Float is a client-side static web application with no backend server.
      </p>

      <div className="info-card">
        <h3>Your GitHub Token &amp; Privacy</h3>
        <p>
          Your Personal Access Token is used only for the active GitHub GraphQL
          request and discarded immediately. It is never retained in state,
          written to <code>localStorage</code>, <code>sessionStorage</code>,
          cookies, or sent to any third-party server — it goes exclusively to{" "}
          <code>https://api.github.com/graphql</code>.
        </p>
      </div>

      <div className="info-card">
        <h3>Rate Limits &amp; Accuracy</h3>
        <p>
          All repository data is fetched live from GitHub using your token&apos;s
          API quota. Metrics are provided as-is for informational evaluation
          only.
        </p>
      </div>
    </main>
  );
}
