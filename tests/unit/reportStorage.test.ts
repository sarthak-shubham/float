import { beforeEach, describe, expect, it } from "vitest";
import { analyzeRepoData } from "../../src/analyzer";
import type { RawRepoData } from "../../src/types";
import {
  clearReportFromSession,
  loadReportFromSession,
  saveReportToSession,
} from "../../src/utils/reportStorage";

function createMockSessionStorage() {
  const store = new Map<string, string>();
  let failOnLarge = false;

  return {
    setFailOnLarge(v: boolean) {
      failOnLarge = v;
    },
    api: {
      getItem(key: string) {
        return store.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        if (failOnLarge && value.length > 500) {
          throw new Error("QuotaExceededError");
        }
        store.set(key, value);
      },
      removeItem(key: string) {
        store.delete(key);
      },
    },
  };
}

function makeReport() {
  const raw: RawRepoData = {
    owner: "acme",
    name: "widget",
    repo: "acme/widget",
    cutoffDate: new Date("2026-10-01T00:00:00.000Z"),
    endDate: new Date("2026-12-01T00:00:00.000Z"),
    generatedAt: new Date("2026-12-01T12:00:00.000Z"),
    meta: {
      url: "https://github.com/acme/widget",
      description: "Test",
      homepageUrl: null,
      stargazerCount: 1,
      forkCount: 0,
      watchers: { totalCount: 1 },
      pushedAt: "2026-12-01T00:00:00.000Z",
      hasIssuesEnabled: true,
      hasDiscussionsEnabled: false,
      defaultBranchRef: { name: "main" },
      licenseInfo: { spdxId: "MIT" },
      primaryLanguage: null,
      languages: { totalSize: 0, edges: [] },
      repositoryTopics: { nodes: [] },
      latestRelease: null,
      contributing: null,
      coc: null,
      issueTpl: null,
      readme1: null,
      readme2: null,
    },
    issues: Array.from({ length: 10 }, (_, idx) => ({
      number: idx + 1,
      title: `Issue ${idx + 1}`,
      state: "OPEN" as const,
      createdAt: "2026-11-01T00:00:00.000Z",
      closedAt: null,
      author: { login: "alice" },
      authorAssociation: "NONE" as const,
      assignees: { nodes: [] },
      labels: { nodes: [] },
      comments: { totalCount: 0 },
      closedByPullRequestsReferences: { nodes: [] },
    })),
    pullRequests: [],
  };
  return analyzeRepoData(raw);
}

describe("reportStorage", () => {
  const mock = createMockSessionStorage();

  beforeEach(() => {
    mock.setFailOnLarge(false);
    (globalThis as unknown as { sessionStorage: Storage }).sessionStorage =
      mock.api as unknown as Storage;
    clearReportFromSession();
  });

  it("saves and rehydrates Date fields", () => {
    const report = makeReport();
    saveReportToSession(report);
    const loaded = loadReportFromSession();
    expect(loaded).not.toBeNull();
    expect(loaded!.cutoffDate).toBeInstanceOf(Date);
    expect(loaded!.endDate).toBeInstanceOf(Date);
    expect(loaded!.generatedAt).toBeInstanceOf(Date);
    expect(loaded!.bucket2.issuesHuman.length).toBe(10);
  });

  it("recovers gracefully from corrupted JSON in sessionStorage", () => {
    mock.api.setItem("float:active_report", "{bad-json");
    expect(loadReportFromSession()).toBeNull();
  });

  it("strips bucket2 when sessionStorage quota is exceeded", () => {
    const report = makeReport();
    const origSet = mock.api.setItem;
    mock.api.setItem = (key: string, val: string) => {
      if (val.includes('"issuesHuman":[{"number":1')) {
        throw new Error("QuotaExceededError");
      }
      origSet(key, val);
    };

    try {
      saveReportToSession(report);
      const loaded = loadReportFromSession();
      expect(loaded).not.toBeNull();
      expect(loaded!.bucket1.totalIssuesHuman).toBe(10);
      expect(loaded!.bucket2.issuesHuman).toEqual([]);
    } finally {
      mock.api.setItem = origSet;
    }
  });
});
