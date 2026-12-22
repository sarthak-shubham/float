import { useEffect, useRef, useState } from "react";
import { analyzeRepoData } from "./analyzer";
import { AnalyzeDialog } from "./components/AnalyzeDialog";
import { HelpPage, TermsPage } from "./components/InfoPages";
import { LoadingView } from "./components/LoadingView";
import { Navbar, type NavPage } from "./components/Navbar";
import { ResultsView } from "./components/ResultsView";
import { SearchBar } from "./components/SearchBar";
import { fetchRepoData, parseRepoInput } from "./github";
import type { RepoEvaluationReport } from "./types";
import {
  clearReportFromSession,
  loadReportFromSession,
  saveReportToSession,
} from "./utils/reportStorage";

const EXAMPLE_REPOS = [
  "kgateway-dev/kgateway",
  "facebook/react",
  "microsoft/vscode",
];

function getRouteFromHash(): NavPage {
  const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  if (hash === "help") return "help";
  if (hash === "terms") return "terms";
  return "home";
}

function setHashForRoute(page: NavPage): void {
  const target = page === "home" ? "#/" : `#/${page}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function App() {
  const [route, setRoute] = useState<NavPage>(() => getRouteFromHash());
  const [report, setReport] = useState<RepoEvaluationReport | null>(() =>
    loadReportFromSession()
  );
  const [searchInput, setSearchInput] = useState(() => {
    const cached = loadReportFromSession();
    return cached ? cached.bucket3.url : "";
  });
  const [inputError, setInputError] = useState<string | null>(null);
  const [pendingRepo, setPendingRepo] = useState<{
    owner: string;
    name: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingRepoLabel, setLoadingRepoLabel] = useState("");
  const [progressText, setProgressText] = useState("Connecting to GitHub...");

  useEffect(() => {
    function handleHashChange() {
      setRoute(getRouteFromHash());
      setInputError(null);
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      abortRef.current?.abort();
    };
  }, []);

  function openDialogForRepo(raw: string) {
    try {
      const parsed = parseRepoInput(raw);
      setInputError(null);
      setSearchInput(raw);
      setPendingRepo(parsed);
    } catch (err) {
      setInputError(
        err instanceof Error ? err.message : "Invalid GitHub repository."
      );
    }
  }

  async function runAnalysis(params: {
    pat: string;
    startDate: Date;
    endDate: Date;
  }) {
    if (!pendingRepo) return;
    const { owner, name } = pendingRepo;
    const label = `${owner}/${name}`;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPendingRepo(null);
    setInputError(null);
    setLoadingRepoLabel(label);
    setProgressText(`Fetching metadata & README for ${label}...`);
    setIsLoading(true);
    setHashForRoute("home");
    setRoute("home");

    try {
      const rawData = await fetchRepoData({
        token: params.pat,
        owner,
        name,
        cutoffDate: params.startDate,
        endDate: params.endDate,
        signal: controller.signal,
        onProgress: (msg) => setProgressText(msg.trim()),
      });
      if (controller.signal.aborted) return;
      const evaluated = analyzeRepoData(rawData);
      setReport(evaluated);
      saveReportToSession(evaluated);
      setSearchInput(evaluated.bucket3.url);
    } catch (err) {
      if (controller.signal.aborted) return;
      setInputError(
        err instanceof Error ? err.message : "Failed to fetch repository data."
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsLoading(false);
      }
    }
  }

  function handleNavigate(page: NavPage) {
    setInputError(null);
    setHashForRoute(page);
    setRoute(page);
  }

  function handleResetHome() {
    abortRef.current?.abort();
    abortRef.current = null;
    setInputError(null);
    setPendingRepo(null);
    setIsLoading(false);
    setReport(null);
    clearReportFromSession();
    setSearchInput("");
    setHashForRoute("home");
    setRoute("home");
  }

  return (
    <>
      <Navbar
        activePage={route}
        onNavigate={handleNavigate}
        onResetHome={handleResetHome}
      />

      {isLoading && (
        <LoadingView
          repoLabel={loadingRepoLabel}
          progressText={progressText}
        />
      )}

      {!isLoading && route === "home" && !report && (
        <main className="home-container">
          <h1 className="hero-title">Understand any repository.</h1>
          <p className="hero-subtitle">
            Paste a GitHub link and get its key metrics in clear tables.
          </p>

          <SearchBar
            value={searchInput}
            onChange={(val) => {
              setSearchInput(val);
              if (inputError) setInputError(null);
            }}
            onSubmit={() => openDialogForRepo(searchInput)}
            error={inputError}
          />

          <div className="example-chips">
            {EXAMPLE_REPOS.map((repo) => (
              <button
                key={repo}
                type="button"
                className="chip-btn"
                onClick={() => openDialogForRepo(repo)}
              >
                {repo}
              </button>
            ))}
          </div>

          <div className="token-hint">
            <span>Don&apos;t have a GitHub personal access token yet?</span>
            <button
              type="button"
              className="token-hint-btn"
              onClick={() => handleNavigate("help")}
            >
              Learn how to get one →
            </button>
          </div>
        </main>
      )}

      {!isLoading && route === "home" && report && (
        <>
          <div style={{ padding: "8px 24px 0" }}>
            <SearchBar
              compact
              value={searchInput}
              onChange={(val) => {
                setSearchInput(val);
                if (inputError) setInputError(null);
              }}
              onSubmit={() => openDialogForRepo(searchInput)}
            />
            {inputError && (
              <div className="results-error-banner" role="alert">
                <span>{inputError}</span>
                <button
                  type="button"
                  className="error-dismiss-btn"
                  onClick={() => setInputError(null)}
                  aria-label="Dismiss error"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          <ResultsView report={report} />
        </>
      )}

      {!isLoading && route === "help" && <HelpPage />}
      {!isLoading && route === "terms" && <TermsPage />}

      {pendingRepo && (
        <AnalyzeDialog
          repoLabel={`${pendingRepo.owner}/${pendingRepo.name}`}
          onCancel={() => setPendingRepo(null)}
          onConfirm={runAnalysis}
        />
      )}
    </>
  );
}
