import type { RepoEvaluationReport } from "../types";

const REPORT_STORAGE_KEY = "float:active_report";

function rehydrateReport(parsed: RepoEvaluationReport): RepoEvaluationReport | null {
  const cutoff = new Date(parsed.cutoffDate);
  const end = new Date(parsed.endDate);
  const generated = new Date(parsed.generatedAt);

  if (
    Number.isNaN(cutoff.getTime()) ||
    Number.isNaN(end.getTime()) ||
    Number.isNaN(generated.getTime())
  ) {
    return null;
  }

  return {
    ...parsed,
    cutoffDate: cutoff,
    endDate: end,
    generatedAt: generated,
  };
}

export function saveReportToSession(report: RepoEvaluationReport): void {
  try {
    sessionStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(report));
  } catch {
    // Fallback if Bucket 2 detail arrays exceed sessionStorage quota.
    try {
      const compact: RepoEvaluationReport = {
        ...report,
        bucket2: {
          prsHuman: [],
          issuesHuman: [],
          prsBots: [],
          issuesBots: [],
        },
      };
      sessionStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage errors gracefully.
    }
  }
}

export function loadReportFromSession(): RepoEvaluationReport | null {
  try {
    const raw = sessionStorage.getItem(REPORT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RepoEvaluationReport;
    if (!parsed || !parsed.repo || !parsed.bucket1 || !parsed.bucket3) {
      return null;
    }
    return rehydrateReport(parsed);
  } catch {
    return null;
  }
}

export function clearReportFromSession(): void {
  try {
    sessionStorage.removeItem(REPORT_STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
}
