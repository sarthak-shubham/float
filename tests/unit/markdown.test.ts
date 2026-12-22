import { describe, expect, it } from "vitest";
import { analyzeRepoData } from "../../src/analyzer";
import { formatReportMarkdown } from "../../src/markdown";
import type { RawRepoData } from "../../src/types";

function makeSampleRaw(): RawRepoData {
  return {
    owner: "acme",
    name: "widget",
    repo: "acme/widget",
    cutoffDate: new Date("2026-10-01T00:00:00.000Z"),
    endDate: new Date("2026-12-01T00:00:00.000Z"),
    generatedAt: new Date("2026-12-01T12:00:00.000Z"),
    meta: {
      url: "https://github.com/acme/widget",
      description: "Test repo",
      homepageUrl: null,
      stargazerCount: 10,
      forkCount: 2,
      watchers: { totalCount: 1 },
      pushedAt: "2026-12-01T10:00:00.000Z",
      hasIssuesEnabled: true,
      hasDiscussionsEnabled: false,
      defaultBranchRef: { name: "main" },
      licenseInfo: { spdxId: "MIT" },
      primaryLanguage: { name: "TypeScript" },
      languages: { totalSize: 0, edges: [] },
      repositoryTopics: { nodes: [] },
      latestRelease: null,
      contributing: null,
      coc: null,
      issueTpl: null,
      readme1: null,
      readme2: null,
    },
    issues: [
      {
        number: 1,
        title: "Human issue",
        state: "OPEN",
        createdAt: "2026-11-01T00:00:00.000Z",
        closedAt: null,
        author: { login: "alice" },
        authorAssociation: "NONE",
        assignees: { nodes: [] },
        labels: { nodes: [] },
        comments: { totalCount: 0 },
        closedByPullRequestsReferences: { nodes: [] },
      },
    ],
    pullRequests: [
      {
        number: 2,
        title: "Bot PR",
        state: "OPEN",
        isDraft: false,
        createdAt: "2026-11-02T00:00:00.000Z",
        mergedAt: null,
        closedAt: null,
        author: { login: "renovate[bot]" },
        authorAssociation: "NONE",
        assignees: { nodes: [] },
        labels: { nodes: [] },
        comments: { totalCount: 0 },
        reviews: { totalCount: 0 },
        closingIssuesReferences: { nodes: [] },
      },
    ],
  };
}

describe("formatReportMarkdown selective options", () => {
  it("includes only selected sections", () => {
    const report = analyzeRepoData(makeSampleRaw());

    const metaOnly = formatReportMarkdown(report, {
      includeMetadata: true,
      includeSummary: false,
      includeDetails: false,
      includeBots: false,
    });
    expect(metaOnly).toContain("## Bucket 3: Repo Metadata & README");
    expect(metaOnly).not.toContain("## Bucket 1: Executive Summary");
    expect(metaOnly).not.toContain("## Bucket 2: Full Detail Tables");

    const botsOnly = formatReportMarkdown(report, {
      includeMetadata: false,
      includeSummary: false,
      includeDetails: false,
      includeBots: true,
    });
    expect(botsOnly).toContain("## Bucket 2: Full Detail Tables");
    expect(botsOnly).toContain("### Bot Activity (0 Issues, 1 PRs)");
    expect(botsOnly).not.toContain("### Issues — Human");
  });
});
