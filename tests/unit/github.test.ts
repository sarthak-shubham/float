import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRepoData, parseRepoInput, validatePatFormat } from "../../src/github";

describe("parseRepoInput", () => {
  it("parses full GitHub URLs with or without .git and trailing paths", () => {
    expect(parseRepoInput("https://github.com/facebook/react")).toEqual({
      owner: "facebook",
      name: "react",
    });
    expect(parseRepoInput("https://github.com/facebook/react.git")).toEqual({
      owner: "facebook",
      name: "react",
    });
    expect(
      parseRepoInput("https://github.com/kgateway-dev/kgateway/issues?q=is%3Aopen")
    ).toEqual({
      owner: "kgateway-dev",
      name: "kgateway",
    });
  });

  it("parses owner/repo shorthand", () => {
    expect(parseRepoInput("  microsoft/vscode  ")).toEqual({
      owner: "microsoft",
      name: "vscode",
    });
  });

  it("throws on invalid inputs", () => {
    expect(() => parseRepoInput("")).toThrow();
    expect(() => parseRepoInput("react")).toThrow();
    expect(() => parseRepoInput("https://gitlab.com/foo/bar")).toThrow();
  });
});

describe("validatePatFormat", () => {
  it("accepts classic, fine-grained, and 40-char hex tokens", () => {
    expect(validatePatFormat("ghp_1234567890abcdefghijklmnopqrstuv")).toBe(true);
    expect(
      validatePatFormat("github_pat_11ABCDEFG0123456789_abcdefghijklmnop")
    ).toBe(true);
    expect(
      validatePatFormat("a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2")
    ).toBe(true);
  });

  it("rejects empty or malformed tokens", () => {
    expect(validatePatFormat("")).toBe(false);
    expect(validatePatFormat("not-a-token")).toBe(false);
    expect(validatePatFormat("ghp_short")).toBe(false);
  });
});

describe("fetchRepoData error handling", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  const baseOpts = {
    token: "ghp_1234567890abcdefghijklmnopqrstuv",
    owner: "acme",
    name: "widget",
    cutoffDate: new Date("2026-10-01T00:00:00.000Z"),
    endDate: new Date("2026-12-01T00:00:00.000Z"),
  };

  it("maps HTTP 401 to an invalid/expired token message", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Bad credentials" }), {
        status: 401,
      })
    );

    await expect(fetchRepoData(baseOpts)).rejects.toThrow(
      /invalid or expired/i
    );
  });

  it("maps HTTP 403 rate limit with x-ratelimit-reset header", async () => {
    const resetSec = Math.floor(Date.now() / 1000) + 600;
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(resetSec),
        },
      })
    );

    await expect(fetchRepoData(baseOpts)).rejects.toThrow(
      /rate limit reached.*Resets at \d{2}:\d{2} UTC/i
    );
  });

  it("maps GraphQL NOT_FOUND cleanly", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          errors: [
            {
              type: "NOT_FOUND",
              message: "Could not resolve to a Repository",
            },
          ],
        }),
        { status: 200 }
      )
    );

    await expect(fetchRepoData(baseOpts)).rejects.toThrow(
      /Repository not found/i
    );
  });

  it("maps network failures cleanly", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchRepoData(baseOpts)).rejects.toThrow(/Network error/i);
  });
});
