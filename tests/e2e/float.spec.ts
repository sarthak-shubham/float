import { expect, test, type Page } from "@playwright/test";

const VALID_TEST_PAT = "ghp_testtoken1234567890abcdefghijklmnop";

function buildMockMeta() {
  return {
    repository: {
      url: "https://github.com/acme/widget",
      description: "Mocked widget repository",
      homepageUrl: null,
      stargazerCount: 420,
      forkCount: 35,
      watchers: { totalCount: 12 },
      pushedAt: "2026-12-20T10:00:00.000Z",
      hasIssuesEnabled: true,
      hasDiscussionsEnabled: false,
      defaultBranchRef: { name: "main" },
      licenseInfo: { spdxId: "Apache-2.0" },
      primaryLanguage: { name: "TypeScript" },
      languages: {
        totalSize: 1000,
        edges: [
          { size: 850, node: { name: "TypeScript" } },
          { size: 150, node: { name: "CSS" } },
        ],
      },
      repositoryTopics: {
        nodes: [{ topic: { name: "react" } }, { topic: { name: "vite" } }],
      },
      latestRelease: {
        tagName: "v1.4.0",
        publishedAt: "2026-12-15T00:00:00.000Z",
      },
      contributing: { oid: "123" },
      coc: null,
      issueTpl: null,
      readme1: { text: "# Widget" },
      readme2: null,
    },
  };
}

function buildMockIssues(count: number) {
  const now = Date.now();
  return {
    repository: {
      issues: {
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: Array.from({ length: count }, (_, idx) => ({
          number: 100 + idx,
          title: `Mock issue #${100 + idx}`,
          state: "OPEN",
          createdAt: new Date(now - (idx + 1) * 3600_000).toISOString(),
          closedAt: null,
          author: { login: idx === 0 ? "dependabot[bot]" : "alice" },
          authorAssociation: "NONE",
          assignees: { nodes: [] },
          labels: { nodes: idx === 1 ? [{ name: "bug" }] : [] },
          comments: { totalCount: 0 },
          closedByPullRequestsReferences: { nodes: [] },
        })),
      },
    },
  };
}

function buildMockPrs(count: number) {
  const now = Date.now();
  return {
    repository: {
      pullRequests: {
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: Array.from({ length: count }, (_, idx) => ({
          number: 200 + idx,
          title: `Mock PR #${200 + idx}`,
          state: idx % 2 === 0 ? "MERGED" : "OPEN",
          isDraft: false,
          createdAt: new Date(now - (idx + 1) * 3600_000).toISOString(),
          mergedAt:
            idx % 2 === 0
              ? new Date(now - idx * 1800_000).toISOString()
              : null,
          closedAt: null,
          author: { login: idx % 3 === 0 ? "maintainer" : "contributor" },
          authorAssociation: idx % 3 === 0 ? "MEMBER" : "CONTRIBUTOR",
          assignees: { nodes: [] },
          labels: { nodes: [] },
          comments: { totalCount: 1 },
          reviews: { totalCount: 1 },
          closingIssuesReferences: { nodes: [] },
        })),
      },
    },
  };
}

async function mockGitHubGraphQL(
  page: Page,
  options?: { issueCount?: number; prCount?: number; delayMs?: number }
) {
  const outgoingUrls: string[] = [];
  await page.route("https://api.github.com/graphql", async (route) => {
    outgoingUrls.push(route.request().url());
    if (options?.delayMs) {
      await new Promise((r) => setTimeout(r, options.delayMs));
    }
    const body = route.request().postDataJSON() as { query: string };
    if (body.query.includes("stargazerCount")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: buildMockMeta() }),
      });
      return;
    }
    if (body.query.includes("issues(")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: buildMockIssues(options?.issueCount ?? 5),
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: buildMockPrs(options?.prCount ?? 30) }),
    });
  });
  return outgoingUrls;
}

async function runSearchFlow(page: Page, repo = "acme/widget") {
  await page.getByLabel("GitHub repository URL or owner/repo").fill(repo);
  await page.getByLabel("Analyze repository").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("GitHub Personal Access Token").fill(VALID_TEST_PAT);
  await page.getByRole("button", { name: "Confirm" }).click();
}

test("full flow, routing, refresh persistence, Float reset, and PAT security", async ({
  page,
  context,
}) => {
  const apiCalls = await mockGitHubGraphQL(page, { issueCount: 5, prCount: 30 });
  await page.goto("/");

  await runSearchFlow(page);

  // Results view renders KPI cards & paginated Full details
  await expect(page.getByRole("heading", { name: "acme/widget" })).toBeVisible();
  await expect(page.getByText("Pull requests (30)")).toBeVisible();
  await expect(page.getByText("Showing 1–25 of 30")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Showing 26–30 of 30")).toBeVisible();

  // Security audit: PAT must NOT be in localStorage, sessionStorage, or cookies
  const storageAudit = await page.evaluate((pat) => {
    const ls = JSON.stringify(window.localStorage);
    const ss = JSON.stringify(window.sessionStorage);
    return {
      inLocal: ls.includes(pat),
      inSession: ss.includes(pat),
      cookies: document.cookie.includes(pat),
      localLen: window.localStorage.length,
    };
  }, VALID_TEST_PAT);
  expect(storageAudit).toEqual({
    inLocal: false,
    inSession: false,
    cookies: false,
    localLen: 0,
  });
  expect(apiCalls.every((u) => u === "https://api.github.com/graphql")).toBe(
    true
  );

  // Navigate to Help -> Refresh -> Click Home -> Results must persist
  await page.getByRole("button", { name: "Help", exact: true }).click();
  await expect(page).toHaveURL(/#\/help$/);
  await page.reload();
  await expect(page).toHaveURL(/#\/help$/);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(page.getByRole("heading", { name: "acme/widget" })).toBeVisible();

  // Opening dialog again must NOT pre-fill PAT (Option A)
  await page.getByLabel("Analyze repository").click();
  await expect(page.getByLabel("GitHub Personal Access Token")).toHaveValue("");
  await page.getByRole("button", { name: "Cancel" }).click();

  // New tab isolation: fresh landing page
  const page2 = await context.newPage();
  await page2.goto("/");
  await expect(
    page2.getByRole("heading", { name: "Understand any repository." })
  ).toBeVisible();
  await page2.close();

  // Clicking Float logo clears active report and returns to Landing
  await page.getByLabel("Float Landing").click();
  await expect(
    page.getByRole("heading", { name: "Understand any repository." })
  ).toBeVisible();
});

test("unknown hash routes fall back safely and corrupted storage recovers", async ({
  page,
}) => {
  await page.goto("/#/nonexistent-admin-route");
  await expect(
    page.getByRole("heading", { name: "Understand any repository." })
  ).toBeVisible();

  await page.evaluate(() => {
    window.sessionStorage.setItem("float:active_report", "{corrupted");
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Understand any repository." })
  ).toBeVisible();
});

test("aborting mid-flight via Float logo prevents stale results", async ({
  page,
}) => {
  await mockGitHubGraphQL(page, { delayMs: 600 });
  await page.goto("/");

  await runSearchFlow(page);
  await expect(page.getByRole("progressbar")).toBeVisible();

  // Reset via Float logo while fetch is in flight
  await page.getByLabel("Float Landing").click();
  await expect(
    page.getByRole("heading", { name: "Understand any repository." })
  ).toBeVisible();

  // Wait past the mocked delay to ensure stale response does not overwrite Landing
  await page.waitForTimeout(800);
  await expect(
    page.getByRole("heading", { name: "Understand any repository." })
  ).toBeVisible();
});

test("shows friendly errors for expired PAT (401) and rate limit (429) while preserving existing results", async ({
  page,
}) => {
  await mockGitHubGraphQL(page, { issueCount: 2, prCount: 2 });
  await page.goto("/");

  // First load a valid report
  await runSearchFlow(page);
  await expect(page.getByRole("heading", { name: "acme/widget" })).toBeVisible();

  // Next request hits 401 (expired PAT)
  await page.unroute("https://api.github.com/graphql");
  await page.route("https://api.github.com/graphql", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ message: "Bad credentials" }),
    });
  });

  await runSearchFlow(page, "facebook/react");
  await expect(page.getByRole("alert")).toContainText(
    "Your GitHub token is invalid or expired."
  );
  // Existing report remains visible
  await expect(page.getByRole("heading", { name: "acme/widget" })).toBeVisible();

  // Dismiss error and test 429 rate limit
  await page.getByLabel("Dismiss error").click();
  await expect(page.getByRole("alert")).toBeHidden();

  await page.unroute("https://api.github.com/graphql");
  await page.route("https://api.github.com/graphql", async (route) => {
    await route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ message: "Too Many Requests" }),
    });
  });

  await runSearchFlow(page, "facebook/react");
  await expect(page.getByRole("alert")).toContainText(
    "GitHub API rate limit reached."
  );
});
