import { useEffect, useState } from "react";
import { formatDateDDMMYYYY } from "../analyzer";
import type { Bucket2Details, RawIssueNode, RawPullRequestNode } from "../types";

type DetailTab = "prs" | "issues" | "bots";

const PAGE_SIZE = 25;

interface DetailTablesProps {
  repo: string;
  bucket2: Bucket2Details;
}

export function DetailTables({ repo, bucket2 }: DetailTablesProps) {
  const { prsHuman, issuesHuman, prsBots, issuesBots } = bucket2;
  const totalBots = prsBots.length + issuesBots.length;

  const [activeTab, setActiveTab] = useState<DetailTab>(() => {
    if (prsHuman.length > 0) return "prs";
    if (issuesHuman.length > 0) return "issues";
    return "bots";
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
    if (prsHuman.length > 0) setActiveTab("prs");
    else if (issuesHuman.length > 0) setActiveTab("issues");
    else setActiveTab("bots");
  }, [repo, prsHuman.length, issuesHuman.length, totalBots]);

  if (prsHuman.length === 0 && issuesHuman.length === 0 && totalBots === 0) {
    return null;
  }

  function handleTabChange(tab: DetailTab) {
    setActiveTab(tab);
    setPage(1);
  }

  const botRows: Array<
    | { kind: "PR"; item: RawPullRequestNode }
    | { kind: "Issue"; item: RawIssueNode }
  > = [
    ...prsBots.map((item) => ({ kind: "PR" as const, item })),
    ...issuesBots.map((item) => ({ kind: "Issue" as const, item })),
  ];

  const totalItems =
    activeTab === "prs"
      ? prsHuman.length
      : activeTab === "issues"
        ? issuesHuman.length
        : botRows.length;

  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const endIdx = Math.min(startIdx + PAGE_SIZE, totalItems);

  return (
    <section className="section-block">
      <div className="detail-header-row">
        <h2 className="section-title" style={{ marginBottom: 0 }}>
          Full details
        </h2>
        <div className="tab-group" role="tablist" aria-label="Full detail tables">
          {prsHuman.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "prs"}
              className={`tab-btn${activeTab === "prs" ? " active" : ""}`}
              onClick={() => handleTabChange("prs")}
            >
              Pull requests ({prsHuman.length})
            </button>
          )}
          {issuesHuman.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "issues"}
              className={`tab-btn${activeTab === "issues" ? " active" : ""}`}
              onClick={() => handleTabChange("issues")}
            >
              Issues ({issuesHuman.length})
            </button>
          )}
          {totalBots > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "bots"}
              className={`tab-btn${activeTab === "bots" ? " active" : ""}`}
              onClick={() => handleTabChange("bots")}
            >
              Bot activity ({totalBots})
            </button>
          )}
        </div>
      </div>

      <div className="table-card table-scroll">
        {activeTab === "prs" && (
          <table className="data-table detail-table">
            <thead>
              <tr>
                <th>#</th>
                <th className="title-col">Title</th>
                <th>State</th>
                <th>Opened</th>
                <th>Merged / Closed</th>
                <th>Author</th>
                <th>Association</th>
                <th>Labels</th>
                <th>Comments</th>
                <th>Reviews</th>
                <th>Linked</th>
              </tr>
            </thead>
            <tbody>
              {prsHuman.slice(startIdx, endIdx).map((p) => {
                const st =
                  p.state === "OPEN" && p.isDraft ? "OPEN (Draft)" : p.state;
                const end = p.mergedAt
                  ? formatDateDDMMYYYY(p.mergedAt)
                  : p.closedAt
                    ? formatDateDDMMYYYY(p.closedAt)
                    : "-";
                const labels = p.labels.nodes.map((l) => l.name).join(", ") || "-";
                const linked =
                  p.closingIssuesReferences.nodes
                    .map((r) => `#${r.number}`)
                    .join(", ") || "-";

                return (
                  <tr key={p.number}>
                    <td>
                      <a
                        href={`https://github.com/${repo}/pull/${p.number}`}
                        target="_blank"
                        rel="noreferrer"
                        className="issue-link"
                      >
                        #{p.number}
                      </a>
                    </td>
                    <td className="title-col">{p.title}</td>
                    <td>
                      <span className="state-pill">{st}</span>
                    </td>
                    <td className="nowrap">{formatDateDDMMYYYY(p.createdAt)}</td>
                    <td className="nowrap">{end}</td>
                    <td>{p.author?.login ?? "ghost"}</td>
                    <td>{p.authorAssociation}</td>
                    <td>{labels}</td>
                    <td className="num-col">{p.comments.totalCount}</td>
                    <td className="num-col">{p.reviews.totalCount}</td>
                    <td>{linked}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {activeTab === "issues" && (
          <table className="data-table detail-table">
            <thead>
              <tr>
                <th>#</th>
                <th className="title-col">Title</th>
                <th>State</th>
                <th>Opened</th>
                <th>Closed</th>
                <th>Author</th>
                <th>Association</th>
                <th>Assignees</th>
                <th>Labels</th>
                <th>Comments</th>
                <th>Linked PRs</th>
              </tr>
            </thead>
            <tbody>
              {issuesHuman.slice(startIdx, endIdx).map((i) => {
                const closed = i.closedAt ? formatDateDDMMYYYY(i.closedAt) : "-";
                const assignees =
                  i.assignees.nodes.map((a) => a.login).join(", ") || "-";
                const labels = i.labels.nodes.map((l) => l.name).join(", ") || "-";
                const linked =
                  i.closedByPullRequestsReferences.nodes
                    .map((r) => `#${r.number}`)
                    .join(", ") || "-";

                return (
                  <tr key={i.number}>
                    <td>
                      <a
                        href={`https://github.com/${repo}/issues/${i.number}`}
                        target="_blank"
                        rel="noreferrer"
                        className="issue-link"
                      >
                        #{i.number}
                      </a>
                    </td>
                    <td className="title-col">{i.title}</td>
                    <td>
                      <span className="state-pill">{i.state}</span>
                    </td>
                    <td className="nowrap">{formatDateDDMMYYYY(i.createdAt)}</td>
                    <td className="nowrap">{closed}</td>
                    <td>{i.author?.login ?? "ghost"}</td>
                    <td>{i.authorAssociation}</td>
                    <td>{assignees}</td>
                    <td>{labels}</td>
                    <td className="num-col">{i.comments.totalCount}</td>
                    <td>{linked}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {activeTab === "bots" && (
          <table className="data-table detail-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>#</th>
                <th className="title-col">Title</th>
                <th>State</th>
                <th>Opened</th>
                <th>Merged / Closed</th>
                <th>Author</th>
                <th>Labels</th>
              </tr>
            </thead>
            <tbody>
              {botRows.slice(startIdx, endIdx).map((row) => {
                const b = row.item;
                const url =
                  row.kind === "PR"
                    ? `https://github.com/${repo}/pull/${b.number}`
                    : `https://github.com/${repo}/issues/${b.number}`;
                const end =
                  row.kind === "PR" && row.item.mergedAt
                    ? formatDateDDMMYYYY(row.item.mergedAt)
                    : b.closedAt
                      ? formatDateDDMMYYYY(b.closedAt)
                      : "-";
                const labels = b.labels.nodes.map((l) => l.name).join(", ") || "-";

                return (
                  <tr key={`${row.kind}-${b.number}`}>
                    <td>{row.kind}</td>
                    <td>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="issue-link"
                      >
                        #{b.number}
                      </a>
                    </td>
                    <td className="title-col">{b.title}</td>
                    <td>
                      <span className="state-pill">{b.state}</span>
                    </td>
                    <td className="nowrap">{formatDateDDMMYYYY(b.createdAt)}</td>
                    <td className="nowrap">{end}</td>
                    <td>{b.author?.login ?? "bot"}</td>
                    <td>{labels}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination-bar">
          <span className="pagination-info">
            Showing {startIdx + 1}–{endIdx} of {totalItems}
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="page-btn"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="pagination-page">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              className="page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
