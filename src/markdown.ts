import { formatDateDDMMYYYY } from "./analyzer";
import type { MarkdownCopyOptions, RepoEvaluationReport } from "./types";

function escapeMd(text: string): string {
  return text.replace(/\r?\n/g, " ").replace(/\|/g, "/").trim();
}

export function formatReportMarkdown(
  report: RepoEvaluationReport,
  options: boolean | MarkdownCopyOptions
): string {
  const opts: MarkdownCopyOptions =
    typeof options === "boolean"
      ? {
          includeMetadata: true,
          includeSummary: true,
          includeDetails: options,
          includeBots: options,
        }
      : options;

  const {
    repo,
    cutoffDate,
    endDate,
    generatedAt,
    bucket3: b3,
    bucket1: b1,
    bucket2: b2,
  } = report;

  const hh = String(generatedAt.getUTCHours()).padStart(2, "0");
  const min = String(generatedAt.getUTCMinutes()).padStart(2, "0");

  const lines: string[] = [
    `# GitHub Evaluation Report: ${repo}`,
    "",
    `**Cohort:** Opened ${formatDateDDMMYYYY(cutoffDate)} to ${formatDateDDMMYYYY(endDate)} UTC | **Generated:** ${formatDateDDMMYYYY(generatedAt)} ${hh}:${min} UTC`,
    "",
  ];

  if (opts.includeMetadata) {
    lines.push(
      "## Bucket 3: Repo Metadata & README",
      "",
      "| Field | Value |",
      "| :--- | :--- |",
      `| **URL** | ${b3.url} |`,
      `| **Description** | ${escapeMd(b3.description)} |`,
      `| **Stats** | Stars: ${b3.stars} | Forks: ${b3.forks} | Watchers: ${b3.watchers} |`,
      `| **License / Branch / Last Push** | ${b3.license} | ${b3.defaultBranch} | ${b3.lastPush} |`,
      `| **Latest Release** | ${b3.latestRelease} |`,
      `| **Languages** | ${b3.languages} |`,
      `| **Topics** | ${b3.topics} |`,
      `| **Community Health** | ${b3.healthFlags} |`,
      ""
    );

    if (b3.readmeExcerpt) {
      lines.push("### README Excerpt", "", b3.readmeExcerpt, "");
    }
  }

  if (opts.includeSummary) {
    lines.push(
      "## Bucket 1: Executive Summary",
    "",
    "### 1. Executive Health & Velocity (Human Cohort)",
    "",
    "| Metric | Issues | Pull Requests |",
    "| :--- | ---: | ---: |",
    `| **Total Created (Human)** | ${b1.totalIssuesHuman} | ${b1.totalPrsHuman} |`,
    `| **Open (Ready / Draft)** | ${b1.openIssuesHuman} | ${b1.openPrsReady} ready / ${b1.openPrsDraft} draft |`,
    `| **Closed (Unmerged for PRs)** | ${b1.closedIssuesHuman} | ${b1.closedPrsHuman} |`,
    `| **Merged** | - | ${b1.mergedPrsHuman} |`,
    `| **Median Time to Merge (Team / Outside)** | - | ${b1.medianMergeTeamDays}d / ${b1.medianMergeOutDays}d |`,
    `| **Median Time to Close (Team / Outside)** | ${b1.medianCloseIssTeamDays}d / ${b1.medianCloseIssOutDays}d | ${b1.medianClosePrTeamDays}d / ${b1.medianClosePrOutDays}d |`,
    `| **Bot Noise (Open / Merged / Closed)** | ${b1.botIssuesOpen} / - / ${b1.botIssuesClosed} | ${b1.botPrsOpen} / ${b1.botPrsMerged} / ${b1.botPrsClosed} |`,
    "",
    "### 2. Contributor Concentration (Human PRs)",
    "",
    "| Group | Unique Authors | Total PRs | Merged | Closed | Open (Ready) | Top 3 Share |",
    "| :--- | ---: | ---: | ---: | ---: | ---: | ---: |",
    `| **Team / Maintainers** | ${b1.teamContrib.uniqueAuthors} | ${b1.teamContrib.totalPrs} | ${b1.teamContrib.merged} | ${b1.teamContrib.closed} | ${b1.teamContrib.openReady} | ${b1.teamContrib.top3Share} |`,
    `| **Outside Contributors** | ${b1.outsideContrib.uniqueAuthors} | ${b1.outsideContrib.totalPrs} | ${b1.outsideContrib.merged} | ${b1.outsideContrib.closed} | ${b1.outsideContrib.openReady} | ${b1.outsideContrib.top3Share} |`,
    "",
    `**Top 5 Outside Contributors:** ${b1.top5OutsideStr}`,
    "",
    "### 3. Review Health & Responsiveness (Non-Draft Open PRs)",
    "",
    "| Metric | Value |",
    "| :--- | :--- |",
    `| **Open Ready PRs with 0 Activity (comments+reviews)** | ${b1.zeroActivityReadyPrs} / ${b1.openPrsReady} |`,
    `| **Median Activity on Open Outside PRs** | ${b1.medianOpenOutsideActivity} |`,
    `| **Stale Open Ready PRs (>30 days)** | ${b1.staleReadyPrs} |`,
    `| **Blocked / Needs-Rebase Open Ready PRs** | ${b1.blockedReadyPrs} |`,
    `| **Merged Outside PR Sizes** | size/xs-s: ${b1.mergedOutsideSizes.xsS} | size/m: ${b1.mergedOutsideSizes.m} | size/l-xl: ${b1.mergedOutsideSizes.lXl} |`,
    "",
    "### 4. Up for Grabs Issues (Actionable & Unclaimed)",
    "",
    "| Issue Bucket | Count |",
    "| :--- | ---: |",
    `| **Total Open (Human)** | ${b1.openIssuesHuman} |`,
    `| **Unclaimed & Actionable** | ${b1.unclaimedCount} |`,
    `| **— good first issue / help wanted** | ${b1.unclaimedGfiCount} |`,
    `| **— bug** | ${b1.unclaimedBugCount} |`,
    `| **— enhancement / feature** | ${b1.unclaimedEnhCount} |`,
    `| **— needs-triage** | ${b1.unclaimedTriageCount} |`,
    ""
  );

    if (b1.unclaimedShortlist.length > 0) {
      lines.push("**Unclaimed Shortlist (newest 25):**", "");
      for (const item of b1.unclaimedShortlist) {
        const lblTag = item.labels.length > 0 ? ` \`(${item.labels.join(", ")})\`` : "";
        let title = escapeMd(item.title);
        if (title.length > 85) title = `${title.slice(0, 82)}...`;
        lines.push(`* [#${item.number}](${item.url}) — ${title}${lblTag}`);
      }
      lines.push("");
    }
  }

  const hasHumanDetails = b2.prsHuman.length > 0 || b2.issuesHuman.length > 0;
  const hasBotDetails = b2.prsBots.length > 0 || b2.issuesBots.length > 0;

  if ((opts.includeDetails && hasHumanDetails) || (opts.includeBots && hasBotDetails)) {
    lines.push("## Bucket 2: Full Detail Tables", "");
  }

  if (opts.includeDetails && hasHumanDetails) {
    lines.push(
      `### Pull Requests — Human (${b2.prsHuman.length})`,
      "",
      "| # | Title | State | Opened | Merged | Closed | Author | Association | Assignees | Labels | Comments | Reviews | Linked Issues |",
      "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | :--- |"
    );

    for (const p of b2.prsHuman) {
      const author = p.author?.login ?? "ghost";
      const assignees = p.assignees.nodes.map((a) => a.login).join(", ");
      const labels = p.labels.nodes.map((l) => l.name).join(", ");
      const st = p.state === "OPEN" && p.isDraft ? "OPEN (Draft)" : p.state;
      const opened = formatDateDDMMYYYY(p.createdAt);
      const merged = p.mergedAt ? formatDateDDMMYYYY(p.mergedAt) : "";
      const closed = p.closedAt ? formatDateDDMMYYYY(p.closedAt) : "";
      const linked = p.closingIssuesReferences.nodes
        .map((r) => `#${r.number} (${r.state})`)
        .join(", ");
      lines.push(
        `| [#${p.number}](https://github.com/${repo}/pull/${p.number}) | ${escapeMd(p.title)} | ${st} | ${opened} | ${merged} | ${closed} | ${author} | ${p.authorAssociation} | ${assignees} | ${labels} | ${p.comments.totalCount} | ${p.reviews.totalCount} | ${linked} |`
      );
    }

    lines.push(
      "",
      `### Issues — Human (${b2.issuesHuman.length})`,
      "",
      "| # | Title | State | Opened | Closed | Author | Association | Assignees | Labels | Comments | Linked PRs |",
      "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- |"
    );

    for (const i of b2.issuesHuman) {
      const author = i.author?.login ?? "ghost";
      const assignees = i.assignees.nodes.map((a) => a.login).join(", ");
      const labels = i.labels.nodes.map((l) => l.name).join(", ");
      const opened = formatDateDDMMYYYY(i.createdAt);
      const closed = i.closedAt ? formatDateDDMMYYYY(i.closedAt) : "";
      const linked = i.closedByPullRequestsReferences.nodes
        .map((r) => `#${r.number} (${r.state})`)
        .join(", ");
      lines.push(
        `| [#${i.number}](https://github.com/${repo}/issues/${i.number}) | ${escapeMd(i.title)} | ${i.state} | ${opened} | ${closed} | ${author} | ${i.authorAssociation} | ${assignees} | ${labels} | ${i.comments.totalCount} | ${linked} |`
      );
    }
  }

  if (opts.includeBots && hasBotDetails) {
    lines.push(
      "",
      `### Bot Activity (${b2.issuesBots.length} Issues, ${b2.prsBots.length} PRs)`,
      "",
      "| Type | # | Title | State | Opened | Merged/Closed | Author | Labels |",
      "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |"
    );

    for (const b of b2.prsBots) {
      const end = b.mergedAt
        ? formatDateDDMMYYYY(b.mergedAt)
        : b.closedAt
          ? formatDateDDMMYYYY(b.closedAt)
          : "";
      lines.push(
        `| PR | [#${b.number}](https://github.com/${repo}/pull/${b.number}) | ${escapeMd(b.title)} | ${b.state} | ${formatDateDDMMYYYY(b.createdAt)} | ${end} | ${b.author?.login ?? "bot"} | ${b.labels.nodes.map((l) => l.name).join(", ")} |`
      );
    }

    for (const b of b2.issuesBots) {
      const end = b.closedAt ? formatDateDDMMYYYY(b.closedAt) : "";
      lines.push(
        `| Issue | [#${b.number}](https://github.com/${repo}/issues/${b.number}) | ${escapeMd(b.title)} | ${b.state} | ${formatDateDDMMYYYY(b.createdAt)} | ${end} | ${b.author?.login ?? "bot"} | ${b.labels.nodes.map((l) => l.name).join(", ")} |`
      );
    }
  }

  return lines.join("\r\n");
}
