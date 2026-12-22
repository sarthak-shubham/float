import { ISSUES_QUERY, META_QUERY, PRS_QUERY } from "./queries";
import type {
  RawIssueNode,
  RawPullRequestNode,
  RawRepoData,
  RawRepoMeta,
} from "./types";

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string; type?: string }>;
}

function formatResetNotice(resetHeader: string | null): string {
  if (!resetHeader) return "";
  const resetSec = Number(resetHeader);
  if (!Number.isFinite(resetSec) || resetSec <= 0) return "";
  const resetDate = new Date(resetSec * 1000);
  const hh = String(resetDate.getUTCHours()).padStart(2, "0");
  const mm = String(resetDate.getUTCMinutes()).padStart(2, "0");
  const minsLeft = Math.max(1, Math.ceil((resetSec * 1000 - Date.now()) / 60000));
  return ` Resets at ${hh}:${mm} UTC (in ~${minsLeft} min).`;
}

interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

interface IssuesPageData {
  repository: {
    issues: {
      pageInfo: PageInfo;
      nodes: RawIssueNode[];
    };
  };
}

interface PullRequestsPageData {
  repository: {
    pullRequests: {
      pageInfo: PageInfo;
      nodes: RawPullRequestNode[];
    };
  };
}

export function validatePatFormat(token: string): boolean {
  const trimmed = token.trim();
  return /^(gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|[a-f0-9]{40})$/i.test(
    trimmed
  );
}

export function parseRepoInput(input: string): { owner: string; name: string } {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/github\.com\/([^/]+)\/([^/?#]+)/i);
  if (urlMatch) {
    return {
      owner: urlMatch[1],
      name: urlMatch[2].replace(/\.git$/i, ""),
    };
  }
  const shortMatch = trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], name: shortMatch[2] };
  }
  throw new Error("Invalid GitHub repo URL or owner/name format.");
}

async function graphqlRequest<T>(
  token: string,
  query: string,
  variables: Record<string, unknown>,
  signal?: AbortSignal
): Promise<T> {
  let res: Response;
  try {
    res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new Error(
      "Network error reaching GitHub. Check your connection and try again."
    );
  }

  const resetHeader = res.headers.get("x-ratelimit-reset");
  const remainingHeader = res.headers.get("x-ratelimit-remaining");

  if (!res.ok) {
    let apiMessage = "";
    try {
      const errJson = (await res.json()) as { message?: string };
      if (typeof errJson?.message === "string") apiMessage = errJson.message;
    } catch {
      // Non-JSON error body (e.g. HTML 502); ignore raw body.
    }

    if (res.status === 401) {
      throw new Error(
        "Your GitHub token is invalid or expired. Please paste a valid PAT and try again."
      );
    }

    if (
      res.status === 429 ||
      (res.status === 403 &&
        (remainingHeader === "0" || /rate limit/i.test(apiMessage)))
    ) {
      throw new Error(
        `GitHub API rate limit reached.${formatResetNotice(resetHeader)} Try a narrower date range or wait until reset.`
      );
    }

    if (res.status === 403) {
      throw new Error(
        "Access denied by GitHub. Check that your token has read access to this repository."
      );
    }

    throw new Error(
      `GitHub API returned HTTP ${res.status}. Please try again.`
    );
  }

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors && json.errors.length > 0) {
    const rateLimited = json.errors.some(
      (e) => e.type === "RATE_LIMITED" || /rate limit/i.test(e.message)
    );
    if (rateLimited) {
      throw new Error(
        `GitHub API rate limit reached.${formatResetNotice(resetHeader)} Try a narrower date range or wait until reset.`
      );
    }

    const notFound = json.errors.some((e) => e.type === "NOT_FOUND");
    if (notFound) {
      throw new Error(
        "Repository not found, or your token does not have read access to it."
      );
    }

    throw new Error(json.errors.map((e) => e.message).join("; "));
  }
  if (!json.data) {
    throw new Error("GitHub API returned empty data.");
  }
  return json.data;
}

export async function fetchRepoData(options: {
  token: string;
  owner: string;
  name: string;
  cutoffDate: Date;
  endDate: Date;
  signal?: AbortSignal;
  onProgress?: (msg: string) => void;
}): Promise<RawRepoData> {
  const { token, owner, name, cutoffDate, endDate, signal, onProgress } =
    options;
  const repo = `${owner}/${name}`;
  const endBound = new Date(
    Date.UTC(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth(),
      endDate.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );

  onProgress?.(`Fetching metadata & README for ${repo}...`);
  const metaData = await graphqlRequest<{ repository: RawRepoMeta }>(
    token,
    META_QUERY,
    { owner, name },
    signal
  );

  onProgress?.(`Fetching issues for ${repo}...`);
  const issues: RawIssueNode[] = [];
  let cursor: string | null = null;
  let done = false;

  while (!done) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const data: IssuesPageData = await graphqlRequest<IssuesPageData>(
      token,
      ISSUES_QUERY,
      { owner, name, cursor },
      signal
    );

    const conn = data.repository.issues;
    for (const node of conn.nodes) {
      const created = new Date(node.createdAt);
      if (created < cutoffDate) {
        done = true;
        break;
      }
      if (created <= endBound) {
        issues.push(node);
      }
    }
    onProgress?.(`  Fetched ${issues.length} issues...`);
    if (!conn.pageInfo.hasNextPage) done = true;
    cursor = conn.pageInfo.endCursor;
  }

  onProgress?.(`Fetching PRs for ${repo}...`);
  const pullRequests: RawPullRequestNode[] = [];
  cursor = null;
  done = false;

  while (!done) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const data: PullRequestsPageData =
      await graphqlRequest<PullRequestsPageData>(
        token,
        PRS_QUERY,
        {
          owner,
          name,
          cursor,
        },
        signal
      );

    const conn = data.repository.pullRequests;
    for (const node of conn.nodes) {
      const created = new Date(node.createdAt);
      if (created < cutoffDate) {
        done = true;
        break;
      }
      if (created <= endBound) {
        pullRequests.push(node);
      }
    }
    onProgress?.(`  Fetched ${pullRequests.length} PRs...`);
    if (!conn.pageInfo.hasNextPage) done = true;
    cursor = conn.pageInfo.endCursor;
  }

  return {
    owner,
    name,
    repo,
    cutoffDate,
    endDate,
    generatedAt: new Date(),
    meta: metaData.repository,
    issues,
    pullRequests,
  };
}
