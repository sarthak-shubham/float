import type {
  AuthorAssociation,
  Bucket1Summary,
  Bucket3Metadata,
  ContribGroupStats,
  RawPullRequestNode,
  RawRepoData,
  RepoEvaluationReport,
} from "./types";

const TEAM_ROLES: ReadonlySet<AuthorAssociation> = new Set([
  "OWNER",
  "MEMBER",
  "COLLABORATOR",
]);

const BOT_RX =
  /(\[bot\]$|^(dependabot|renovate|github-actions|codecov|stale|mergify|k8s-ci-robot|prow|pre-commit-ci|snyk-bot|allcontributors|netlify|vercel)(-bot)?$)/i;

const NON_ACTIONABLE_LABEL_RX =
  /^(question|duplicate|wontfix|invalid|stale|on hold|blocked)$/i;

function isBotLogin(login?: string | null): boolean {
  if (!login) return false;
  return BOT_RX.test(login);
}

function isTeamRole(assoc: AuthorAssociation): boolean {
  return TEAM_ROLES.has(assoc);
}

function median(values: number[]): string {
  if (values.length === 0) return "-";
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const val =
    sorted.length % 2 === 1
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  return val.toFixed(1);
}

function daysBetween(startIso: string, endIso: string): number {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  return ms / (1000 * 60 * 60 * 24);
}

export function formatDateDDMMYYYY(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function computeContribStats(list: RawPullRequestNode[]): {
  stats: ContribGroupStats;
  grouped: Array<{ login: string; prs: RawPullRequestNode[]; merged: number }>;
} {
  const map = new Map<string, RawPullRequestNode[]>();
  for (const pr of list) {
    const login = pr.author?.login ?? "ghost";
    const arr = map.get(login) ?? [];
    arr.push(pr);
    map.set(login, arr);
  }

  const grouped = Array.from(map.entries())
    .map(([login, prs]) => ({
      login,
      prs,
      merged: prs.filter((p) => p.state === "MERGED").length,
    }))
    .sort((a, b) => b.prs.length - a.prs.length);

  const top3Sum = grouped
    .slice(0, 3)
    .reduce((acc, g) => acc + g.prs.length, 0);
  const top3Share =
    list.length > 0 ? `${Math.round((top3Sum / list.length) * 100)}%` : "0%";

  return {
    stats: {
      uniqueAuthors: grouped.length,
      totalPrs: list.length,
      merged: list.filter((p) => p.state === "MERGED").length,
      closed: list.filter((p) => p.state === "CLOSED").length,
      openReady: list.filter((p) => p.state === "OPEN" && !p.isDraft).length,
      top3Share,
    },
    grouped,
  };
}

export function analyzeRepoData(raw: RawRepoData): RepoEvaluationReport {
  const { repo, cutoffDate, endDate, generatedAt, meta, issues, pullRequests } =
    raw;

  const issHuman = issues.filter((i) => !isBotLogin(i.author?.login));
  const issBots = issues.filter((i) => isBotLogin(i.author?.login));
  const prHuman = pullRequests.filter((p) => !isBotLogin(p.author?.login));
  const prBots = pullRequests.filter((p) => isBotLogin(p.author?.login));

  const prTeam = prHuman.filter((p) => isTeamRole(p.authorAssociation));
  const prOut = prHuman.filter((p) => !isTeamRole(p.authorAssociation));
  const issTeam = issHuman.filter((i) => isTeamRole(i.authorAssociation));
  const issOut = issHuman.filter((i) => !isTeamRole(i.authorAssociation));

  const prOpenAll = prHuman.filter((p) => p.state === "OPEN");
  const prOpenDraft = prOpenAll.filter((p) => p.isDraft);
  const prOpenReady = prOpenAll.filter((p) => !p.isDraft);
  const prOutOpenReady = prOut.filter((p) => p.state === "OPEN" && !p.isDraft);

  const prMergeTeamDays = prTeam
    .filter((p) => p.state === "MERGED" && p.mergedAt)
    .map((p) => daysBetween(p.createdAt, p.mergedAt!));
  const prMergeOutDays = prOut
    .filter((p) => p.state === "MERGED" && p.mergedAt)
    .map((p) => daysBetween(p.createdAt, p.mergedAt!));

  const prCloseTeamDays = prTeam
    .filter((p) => p.state === "CLOSED" && p.closedAt)
    .map((p) => daysBetween(p.createdAt, p.closedAt!));
  const prCloseOutDays = prOut
    .filter((p) => p.state === "CLOSED" && p.closedAt)
    .map((p) => daysBetween(p.createdAt, p.closedAt!));

  const issCloseTeamDays = issTeam
    .filter((i) => i.state === "CLOSED" && i.closedAt)
    .map((i) => daysBetween(i.createdAt, i.closedAt!));
  const issCloseOutDays = issOut
    .filter((i) => i.state === "CLOSED" && i.closedAt)
    .map((i) => daysBetween(i.createdAt, i.closedAt!));

  const teamStats = computeContribStats(prTeam);
  const outStats = computeContribStats(prOut);

  const top5Outside = outStats.grouped.slice(0, 5).map((g) => ({
    login: g.login,
    prs: g.prs.length,
    merged: g.merged,
  }));

  const top5OutsideStr =
    top5Outside.length > 0
      ? top5Outside
          .map((g) => `${g.login} (${g.prs} PRs, ${g.merged} merged)`)
          .join(", ")
      : "None";

  const zeroActivityReadyPrs = prOpenReady.filter(
    (p) => p.comments.totalCount + p.reviews.totalCount === 0
  ).length;

  const outOpenActivityVals = prOutOpenReady.map(
    (p) => p.comments.totalCount + p.reviews.totalCount
  );

  const staleReadyPrs = prOpenReady.filter(
    (p) =>
      (generatedAt.getTime() - new Date(p.createdAt).getTime()) /
        (1000 * 60 * 60 * 24) >
      30
  ).length;

  const blockedReadyPrs = prOpenReady.filter((p) =>
    p.labels.nodes.some((l) => /needs-rebase|blocked|conflict/i.test(l.name))
  ).length;

  let szXsS = 0;
  let szM = 0;
  let szLxl = 0;
  for (const p of prOut.filter((x) => x.state === "MERGED")) {
    const names = p.labels.nodes.map((l) => l.name.toLowerCase());
    if (names.some((n) => /size\/(xs|s)\b/.test(n))) szXsS++;
    else if (names.some((n) => /size\/m\b/.test(n))) szM++;
    else if (names.some((n) => /size\/(l|xl)\b/.test(n))) szLxl++;
  }

  const issOpenHuman = issHuman.filter((i) => i.state === "OPEN");
  const issUnclaimed = issOpenHuman.filter(
    (i) =>
      i.assignees.nodes.length === 0 &&
      i.closedByPullRequestsReferences.nodes.length === 0 &&
      !i.labels.nodes.some((l) => NON_ACTIONABLE_LABEL_RX.test(l.name))
  );

  const hasLabel = (
    node: { labels: { nodes: Array<{ name: string }> } },
    rx: RegExp
  ) => node.labels.nodes.some((l) => rx.test(l.name));

  const bucket1: Bucket1Summary = {
    totalIssuesHuman: issHuman.length,
    openIssuesHuman: issOpenHuman.length,
    closedIssuesHuman: issHuman.filter((i) => i.state === "CLOSED").length,
    totalPrsHuman: prHuman.length,
    openPrsReady: prOpenReady.length,
    openPrsDraft: prOpenDraft.length,
    closedPrsHuman: prHuman.filter((p) => p.state === "CLOSED").length,
    mergedPrsHuman: prHuman.filter((p) => p.state === "MERGED").length,
    medianMergeTeamDays: median(prMergeTeamDays),
    medianMergeOutDays: median(prMergeOutDays),
    medianClosePrTeamDays: median(prCloseTeamDays),
    medianClosePrOutDays: median(prCloseOutDays),
    medianCloseIssTeamDays: median(issCloseTeamDays),
    medianCloseIssOutDays: median(issCloseOutDays),
    botIssuesOpen: issBots.filter((i) => i.state === "OPEN").length,
    botIssuesClosed: issBots.filter((i) => i.state === "CLOSED").length,
    botPrsOpen: prBots.filter((p) => p.state === "OPEN").length,
    botPrsMerged: prBots.filter((p) => p.state === "MERGED").length,
    botPrsClosed: prBots.filter((p) => p.state === "CLOSED").length,
    teamContrib: teamStats.stats,
    outsideContrib: outStats.stats,
    top5Outside,
    top5OutsideStr,
    zeroActivityReadyPrs,
    medianOpenOutsideActivity: median(outOpenActivityVals),
    staleReadyPrs,
    blockedReadyPrs,
    mergedOutsideSizes: { xsS: szXsS, m: szM, lXl: szLxl },
    unclaimedCount: issUnclaimed.length,
    unclaimedGfiCount: issUnclaimed.filter((i) =>
      hasLabel(i, /good first issue|help wanted/i)
    ).length,
    unclaimedBugCount: issUnclaimed.filter((i) => hasLabel(i, /\bbug\b/i))
      .length,
    unclaimedEnhCount: issUnclaimed.filter((i) =>
      hasLabel(i, /enhancement|feature/i)
    ).length,
    unclaimedTriageCount: issUnclaimed.filter((i) =>
      hasLabel(i, /needs-triage/i)
    ).length,
    unclaimedShortlist: issUnclaimed.slice(0, 25).map((i) => ({
      number: i.number,
      title: i.title,
      url: `https://github.com/${repo}/issues/${i.number}`,
      labels: i.labels.nodes.map((l) => l.name),
    })),
  };

  const languageShares =
    meta.languages.totalSize > 0
      ? meta.languages.edges.map((e) => ({
          name: e.node.name,
          percent: Number(
            ((e.size / meta.languages.totalSize) * 100).toFixed(1)
          ),
        }))
      : [];

  const langs =
    languageShares.length > 0
      ? languageShares.map((l) => `${l.name} (${l.percent.toFixed(1)}%)`).join(", ")
      : "N/A";

  const topics =
    meta.repositoryTopics.nodes.length > 0
      ? meta.repositoryTopics.nodes.map((t) => t.topic.name).join(", ")
      : "None";

  const latestRelease = meta.latestRelease
    ? `${meta.latestRelease.tagName} (${formatDateDDMMYYYY(meta.latestRelease.publishedAt)})`
    : "None";

  const healthFlags = [
    `CONTRIBUTING: ${meta.contributing ? "Yes" : "No"}`,
    `CoC: ${meta.coc ? "Yes" : "No"}`,
    `Issue Templates: ${meta.issueTpl ? "Yes" : "No"}`,
    `Discussions: ${meta.hasDiscussionsEnabled ? "Yes" : "No"}`,
  ].join(" | ");

  const readmeRaw = meta.readme1?.text || meta.readme2?.text || "";
  const readmeExcerpt =
    readmeRaw.length > 2500
      ? `${readmeRaw.slice(0, 2500).trim()}\n\n...[README truncated]`
      : readmeRaw.trim();

  const bucket3: Bucket3Metadata = {
    url: meta.url,
    description: meta.description ?? "",
    stars: meta.stargazerCount,
    forks: meta.forkCount,
    watchers: meta.watchers.totalCount,
    license: meta.licenseInfo?.spdxId ?? "None",
    defaultBranch: meta.defaultBranchRef?.name ?? "N/A",
    lastPush: formatDateDDMMYYYY(meta.pushedAt),
    latestRelease,
    languages: langs,
    languageShares,
    topics,
    healthFlags,
    readmeExcerpt,
  };

  return {
    repo,
    cutoffDate,
    endDate,
    generatedAt,
    bucket3,
    bucket1,
    bucket2: {
      prsHuman: prHuman,
      issuesHuman: issHuman,
      prsBots: prBots,
      issuesBots: issBots,
    },
  };
}
