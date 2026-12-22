import { describe, expect, it } from "vitest";
import { analyzeRepoData } from "../../src/analyzer";
import type { RawRepoData } from "../../src/types";

function makeBaseRaw(overrides?: Partial<RawRepoData>): RawRepoData {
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
      stargazerCount: 100,
      forkCount: 10,
      watchers: { totalCount: 5 },
      pushedAt: "2026-12-01T10:00:00.000Z",
      hasIssuesEnabled: true,
      hasDiscussionsEnabled: false,
      defaultBranchRef: { name: "main" },
      licenseInfo: { spdxId: "MIT" },
      primaryLanguage: { name: "TypeScript" },
      languages: {
        totalSize: 1000,
        edges: [
          { size: 800, node: { name: "TypeScript" } },
          { size: 200, node: { name: "CSS" } },
        ],
      },
      repositoryTopics: { nodes: [{ topic: { name: "cli" } }] },
      latestRelease: null,
      contributing: { oid: "abc" },
      coc: null,
      issueTpl: null,
      readme1: { text: "# Widget" },
      readme2: null,
    },
    issues: [],
    pullRequests: [],
    ...overrides,
  };
}

describe("analyzeRepoData", () => {
  it("handles empty issues and PRs cleanly", () => {
    const report = analyzeRepoData(makeBaseRaw());
    expect(report.bucket1.totalIssuesHuman).toBe(0);
    expect(report.bucket1.totalPrsHuman).toBe(0);
    expect(report.bucket1.top5Outside).toEqual([]);
    expect(report.bucket3.languageShares).toEqual([
      { name: "TypeScript", percent: 80 },
      { name: "CSS", percent: 20 },
    ]);
  });

  it("separates bots, team vs outside, and unclaimed issues", () => {
    const report = analyzeRepoData(
      makeBaseRaw({
        issues: [
          {
            number: 1,
            title: "Open unclaimed bug",
            state: "OPEN",
            createdAt: "2026-11-10T00:00:00.000Z",
            closedAt: null,
            author: { login: "alice" },
            authorAssociation: "NONE",
            assignees: { nodes: [] },
            labels: { nodes: [{ name: "bug" }] },
            comments: { totalCount: 0 },
            closedByPullRequestsReferences: { nodes: [] },
          },
          {
            number: 2,
            title: "Duplicate issue",
            state: "OPEN",
            createdAt: "2026-11-11T00:00:00.000Z",
            closedAt: null,
            author: { login: "bob" },
            authorAssociation: "NONE",
            assignees: { nodes: [] },
            labels: { nodes: [{ name: "duplicate" }] },
            comments: { totalCount: 0 },
            closedByPullRequestsReferences: { nodes: [] },
          },
          {
            number: 3,
            title: "Bot alert",
            state: "OPEN",
            createdAt: "2026-11-12T00:00:00.000Z",
            closedAt: null,
            author: { login: "dependabot[bot]" },
            authorAssociation: "NONE",
            assignees: { nodes: [] },
            labels: { nodes: [] },
            comments: { totalCount: 0 },
            closedByPullRequestsReferences: { nodes: [] },
          },
        ],
        pullRequests: [
          {
            number: 10,
            title: "Team PR",
            state: "MERGED",
            isDraft: false,
            createdAt: "2026-11-01T00:00:00.000Z",
            mergedAt: "2026-11-03T00:00:00.000Z",
            closedAt: "2026-11-03T00:00:00.000Z",
            author: { login: "maintainer" },
            authorAssociation: "MEMBER",
            assignees: { nodes: [] },
            labels: { nodes: [] },
            comments: { totalCount: 1 },
            reviews: { totalCount: 1 },
            closingIssuesReferences: { nodes: [] },
          },
          {
            number: 11,
            title: "Outside PR",
            state: "OPEN",
            isDraft: false,
            createdAt: "2026-11-20T00:00:00.000Z",
            mergedAt: null,
            closedAt: null,
            author: null,
            authorAssociation: "FIRST_TIME_CONTRIBUTOR",
            assignees: { nodes: [] },
            labels: { nodes: [{ name: "blocked" }] },
            comments: { totalCount: 0 },
            reviews: { totalCount: 0 },
            closingIssuesReferences: { nodes: [] },
          },
        ],
      })
    );

    expect(report.bucket1.totalIssuesHuman).toBe(2);
    expect(report.bucket1.botIssuesOpen).toBe(1);
    expect(report.bucket1.unclaimedCount).toBe(1);
    expect(report.bucket1.unclaimedBugCount).toBe(1);
    expect(report.bucket1.teamContrib.merged).toBe(1);
    expect(report.bucket1.outsideContrib.openReady).toBe(1);
    expect(report.bucket1.top5Outside[0]).toEqual({
      login: "ghost",
      prs: 1,
      merged: 0,
    });
    expect(report.bucket1.blockedReadyPrs).toBe(1);
    expect(report.bucket1.zeroActivityReadyPrs).toBe(1);
    expect(report.bucket1.medianMergeTeamDays).toBe("2.0");
  });
});
