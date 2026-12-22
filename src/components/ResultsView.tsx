import type { RepoEvaluationReport } from "../types";
import { CopyMarkdownButton } from "./CopyMarkdownButton";
import { DetailTables } from "./DetailTables";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatReadableDate(d: Date): string {
  const day = d.getUTCDate();
  const mon = MONTHS[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  return `${day} ${mon} ${year}`;
}

function formatReadableDateTime(d: Date): string {
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${formatReadableDate(d)}, ${hh}:${mm} UTC`;
}

function formatRelease(raw: string): string {
  if (raw === "None") return "None";
  const m = raw.match(/^(.+?)\s+\((\d{2})-(\d{2})-(\d{4})\)$/);
  if (!m) return raw;
  const d = new Date(
    Date.UTC(Number(m[4]), Number(m[3]) - 1, Number(m[2]))
  );
  return `${m[1]}, ${formatReadableDate(d)}`;
}

interface ResultsViewProps {
  report: RepoEvaluationReport;
}

export function ResultsView({ report }: ResultsViewProps) {
  const { repo, cutoffDate, endDate, generatedAt, bucket3: b3, bucket1: b1 } =
    report;
  const contributingYes = b3.healthFlags.includes("CONTRIBUTING: Yes")
    ? "Yes"
    : "No";
  const displayUrl = b3.url.replace(/^https?:\/\//i, "");

  return (
    <div className="results-page">
      <div className="results-header">
        <div>
          <h1 className="results-title">{repo}</h1>
          {b3.description && <p className="results-desc">{b3.description}</p>}
          <p className="results-meta-line">
            Issues and pull requests opened {formatReadableDate(cutoffDate)} –{" "}
            {formatReadableDate(endDate)}, generated{" "}
            {formatReadableDateTime(generatedAt)}.
          </p>
        </div>
        <CopyMarkdownButton report={report} />
      </div>

      {/* 4 KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Stars</div>
          <div className="kpi-value">{b3.stars.toLocaleString()}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Pull requests opened</div>
          <div className="kpi-value">{b1.totalPrsHuman.toLocaleString()}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Pull requests merged</div>
          <div className="kpi-value">{b1.mergedPrsHuman.toLocaleString()}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Issues opened</div>
          <div className="kpi-value">
            {b1.totalIssuesHuman.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Repository & Languages */}
      <div className="two-col-grid">
        <section>
          <h2 className="section-title">Repository</h2>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="field-col">Field</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="field-col">License</td>
                  <td>{b3.license}</td>
                </tr>
                <tr>
                  <td className="field-col">Latest release</td>
                  <td>{formatRelease(b3.latestRelease)}</td>
                </tr>
                <tr>
                  <td className="field-col">Contributing guide</td>
                  <td>{contributingYes}</td>
                </tr>
                <tr>
                  <td className="field-col">Topics</td>
                  <td>{b3.topics}</td>
                </tr>
                <tr>
                  <td className="field-col">URL</td>
                  <td>
                    <a
                      href={b3.url}
                      target="_blank"
                      rel="noreferrer"
                      className="issue-link"
                    >
                      {displayUrl}
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="section-title">Languages</h2>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="field-col">Language</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                {b3.languageShares.length === 0 ? (
                  <tr>
                    <td colSpan={2}>No language data available.</td>
                  </tr>
                ) : (
                  b3.languageShares.map((lang) => (
                    <tr key={lang.name}>
                      <td className="field-col">{lang.name}</td>
                      <td>
                        <div className="lang-share-cell">
                          <span className="lang-pct">
                            {lang.percent.toFixed(1)}%
                          </span>
                          <div className="lang-bar-track" aria-hidden="true">
                            <div
                              className="lang-bar-fill"
                              style={{ width: `${Math.max(lang.percent, 2)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Issues and Pull Requests */}
      <section className="section-block">
        <h2 className="section-title">Issues and pull requests</h2>
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Metric (human authors)</th>
                <th>Issues</th>
                <th>Pull requests</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total created</td>
                <td className="num-col">{b1.totalIssuesHuman}</td>
                <td className="num-col">{b1.totalPrsHuman}</td>
              </tr>
              <tr>
                <td>Open</td>
                <td className="num-col">{b1.openIssuesHuman}</td>
                <td className="num-col">
                  {b1.openPrsReady} ready, {b1.openPrsDraft} draft
                </td>
              </tr>
              <tr>
                <td>Closed (PRs: without merging)</td>
                <td className="num-col">{b1.closedIssuesHuman}</td>
                <td className="num-col">{b1.closedPrsHuman}</td>
              </tr>
              <tr>
                <td>Merged</td>
                <td className="num-col">-</td>
                <td className="num-col">{b1.mergedPrsHuman}</td>
              </tr>
              <tr>
                <td>Median time to merge (team / outside)</td>
                <td className="num-col">-</td>
                <td className="num-col">
                  {b1.medianMergeTeamDays}d / {b1.medianMergeOutDays}d
                </td>
              </tr>
              <tr>
                <td>Median time to close (team / outside)</td>
                <td className="num-col">
                  {b1.medianCloseIssTeamDays}d / {b1.medianCloseIssOutDays}d
                </td>
                <td className="num-col">
                  {b1.medianClosePrTeamDays}d / {b1.medianClosePrOutDays}d
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Who Contributes */}
      <section className="section-block">
        <h2 className="section-title">Who contributes</h2>
        <div className="table-stack">
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Group</th>
                  <th>Authors</th>
                  <th>Total PRs</th>
                  <th>Merged</th>
                  <th>Closed</th>
                  <th>Open, ready</th>
                  <th>Top 3 share</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Team and maintainers</td>
                  <td className="num-col">{b1.teamContrib.uniqueAuthors}</td>
                  <td className="num-col">{b1.teamContrib.totalPrs}</td>
                  <td className="num-col">{b1.teamContrib.merged}</td>
                  <td className="num-col">{b1.teamContrib.closed}</td>
                  <td className="num-col">{b1.teamContrib.openReady}</td>
                  <td className="num-col">{b1.teamContrib.top3Share}</td>
                </tr>
                <tr>
                  <td>Outside contributors</td>
                  <td className="num-col">{b1.outsideContrib.uniqueAuthors}</td>
                  <td className="num-col">{b1.outsideContrib.totalPrs}</td>
                  <td className="num-col">{b1.outsideContrib.merged}</td>
                  <td className="num-col">{b1.outsideContrib.closed}</td>
                  <td className="num-col">{b1.outsideContrib.openReady}</td>
                  <td className="num-col">{b1.outsideContrib.top3Share}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: "52%" }}>Top outside contributors</th>
                  <th>PRs</th>
                  <th>Merged</th>
                </tr>
              </thead>
              <tbody>
                {b1.top5Outside.length === 0 ? (
                  <tr>
                    <td colSpan={3}>No outside contributors in this window.</td>
                  </tr>
                ) : (
                  b1.top5Outside.map((c) => (
                    <tr key={c.login}>
                      <td>{c.login}</td>
                      <td className="num-col">{c.prs}</td>
                      <td className="num-col">{c.merged}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Review Health & Up for Grabs */}
      <div className="two-col-grid">
        <section>
          <h2 className="section-title">Review health</h2>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Open, non-draft PRs</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>With no comments or reviews</td>
                  <td className="num-col">
                    {b1.zeroActivityReadyPrs} of {b1.openPrsReady}
                  </td>
                </tr>
                <tr>
                  <td>Median activity, outside PRs</td>
                  <td className="num-col">{b1.medianOpenOutsideActivity}</td>
                </tr>
                <tr>
                  <td>Stale for over 30 days</td>
                  <td className="num-col">{b1.staleReadyPrs}</td>
                </tr>
                <tr>
                  <td>Blocked or needing rebase</td>
                  <td className="num-col">{b1.blockedReadyPrs}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="section-title">Up for grabs</h2>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Issue bucket</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Open issues (human)</td>
                  <td className="num-col">{b1.openIssuesHuman}</td>
                </tr>
                <tr>
                  <td>Unclaimed and actionable</td>
                  <td className="num-col">{b1.unclaimedCount}</td>
                </tr>
                <tr>
                  <td>Good first issue or help wanted</td>
                  <td className="num-col">{b1.unclaimedGfiCount}</td>
                </tr>
                <tr>
                  <td>Bug</td>
                  <td className="num-col">{b1.unclaimedBugCount}</td>
                </tr>
                <tr>
                  <td>Enhancement or feature</td>
                  <td className="num-col">{b1.unclaimedEnhCount}</td>
                </tr>
                <tr>
                  <td>Needs triage</td>
                  <td className="num-col">{b1.unclaimedTriageCount}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Unclaimed Issues */}
      <section className="section-block">
        <h2 className="section-title">Unclaimed issues</h2>
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: "110px" }}>Issue</th>
                <th>Title</th>
              </tr>
            </thead>
            <tbody>
              {b1.unclaimedShortlist.length === 0 ? (
                <tr>
                  <td colSpan={2}>No unclaimed actionable issues found.</td>
                </tr>
              ) : (
                b1.unclaimedShortlist.map((item) => (
                  <tr key={item.number}>
                    <td>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="issue-link"
                      >
                        #{item.number}
                      </a>
                    </td>
                    <td>{item.title}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <DetailTables repo={repo} bucket2={report.bucket2} />
    </div>
  );
}
