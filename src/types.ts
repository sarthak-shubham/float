export type AuthorAssociation =
  | "COLLABORATOR"
  | "CONTRIBUTOR"
  | "FIRST_TIMER"
  | "FIRST_TIME_CONTRIBUTOR"
  | "MANNEQUIN"
  | "MEMBER"
  | "NONE"
  | "OWNER";

export interface RawRepoMeta {
  url: string;
  description: string | null;
  homepageUrl: string | null;
  stargazerCount: number;
  forkCount: number;
  watchers: { totalCount: number };
  pushedAt: string;
  hasIssuesEnabled: boolean;
  hasDiscussionsEnabled: boolean;
  defaultBranchRef: { name: string } | null;
  licenseInfo: { spdxId: string } | null;
  primaryLanguage: { name: string } | null;
  languages: {
    totalSize: number;
    edges: Array<{
      size: number;
      node: { name: string };
    }>;
  };
  repositoryTopics: {
    nodes: Array<{ topic: { name: string } }>;
  };
  latestRelease: {
    tagName: string;
    publishedAt: string;
  } | null;
  contributing: { oid: string } | null;
  coc: { oid: string } | null;
  issueTpl: { oid: string } | null;
  readme1: { text?: string | null } | null;
  readme2: { text?: string | null } | null;
}

export interface RawIssueNode {
  number: number;
  title: string;
  state: "OPEN" | "CLOSED";
  createdAt: string;
  closedAt: string | null;
  author: { login: string } | null;
  authorAssociation: AuthorAssociation;
  assignees: { nodes: Array<{ login: string }> };
  labels: { nodes: Array<{ name: string }> };
  comments: { totalCount: number };
  closedByPullRequestsReferences: {
    nodes: Array<{ number: number; state: string }>;
  };
}

export interface RawPullRequestNode {
  number: number;
  title: string;
  state: "OPEN" | "CLOSED" | "MERGED";
  isDraft: boolean;
  createdAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  author: { login: string } | null;
  authorAssociation: AuthorAssociation;
  assignees: { nodes: Array<{ login: string }> };
  labels: { nodes: Array<{ name: string }> };
  comments: { totalCount: number };
  reviews: { totalCount: number };
  closingIssuesReferences: {
    nodes: Array<{ number: number; state: string }>;
  };
}

export interface RawRepoData {
  owner: string;
  name: string;
  repo: string;
  cutoffDate: Date;
  endDate: Date;
  generatedAt: Date;
  meta: RawRepoMeta;
  issues: RawIssueNode[];
  pullRequests: RawPullRequestNode[];
}

export interface LanguageShare {
  name: string;
  percent: number;
}

export interface Bucket3Metadata {
  url: string;
  description: string;
  stars: number;
  forks: number;
  watchers: number;
  license: string;
  defaultBranch: string;
  lastPush: string;
  latestRelease: string;
  languages: string;
  languageShares: LanguageShare[];
  topics: string;
  healthFlags: string;
  readmeExcerpt: string;
}

export interface ContribGroupStats {
  uniqueAuthors: number;
  totalPrs: number;
  merged: number;
  closed: number;
  openReady: number;
  top3Share: string;
}

export interface TopContributorItem {
  login: string;
  prs: number;
  merged: number;
}

export interface UnclaimedIssueItem {
  number: number;
  title: string;
  url: string;
  labels: string[];
}

export interface Bucket1Summary {
  totalIssuesHuman: number;
  openIssuesHuman: number;
  closedIssuesHuman: number;
  totalPrsHuman: number;
  openPrsReady: number;
  openPrsDraft: number;
  closedPrsHuman: number;
  mergedPrsHuman: number;
  medianMergeTeamDays: string;
  medianMergeOutDays: string;
  medianClosePrTeamDays: string;
  medianClosePrOutDays: string;
  medianCloseIssTeamDays: string;
  medianCloseIssOutDays: string;
  botIssuesOpen: number;
  botIssuesClosed: number;
  botPrsOpen: number;
  botPrsMerged: number;
  botPrsClosed: number;
  teamContrib: ContribGroupStats;
  outsideContrib: ContribGroupStats;
  top5Outside: TopContributorItem[];
  top5OutsideStr: string;
  zeroActivityReadyPrs: number;
  medianOpenOutsideActivity: string;
  staleReadyPrs: number;
  blockedReadyPrs: number;
  mergedOutsideSizes: { xsS: number; m: number; lXl: number };
  unclaimedCount: number;
  unclaimedGfiCount: number;
  unclaimedBugCount: number;
  unclaimedEnhCount: number;
  unclaimedTriageCount: number;
  unclaimedShortlist: UnclaimedIssueItem[];
}

export interface Bucket2Details {
  prsHuman: RawPullRequestNode[];
  issuesHuman: RawIssueNode[];
  prsBots: RawPullRequestNode[];
  issuesBots: RawIssueNode[];
}

export interface MarkdownCopyOptions {
  includeMetadata: boolean;
  includeSummary: boolean;
  includeDetails: boolean;
  includeBots: boolean;
}

export interface RepoEvaluationReport {
  repo: string;
  cutoffDate: Date;
  endDate: Date;
  generatedAt: Date;
  bucket3: Bucket3Metadata;
  bucket1: Bucket1Summary;
  bucket2: Bucket2Details;
}
