import { useEffect, useState, type FormEvent } from "react";
import { validatePatFormat } from "../github";
import { DateRangePicker } from "./DateRangePicker";

interface AnalyzeDialogProps {
  repoLabel: string;
  onCancel: () => void;
  onConfirm: (params: { pat: string; startDate: Date; endDate: Date }) => void;
}

function getDefaultRange(): { startDate: Date; endDate: Date } {
  const now = new Date();
  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const startDate = new Date(endDate.getTime() - 60 * 24 * 60 * 60 * 1000);
  return { startDate, endDate };
}

export function AnalyzeDialog({
  repoLabel,
  onCancel,
  onConfirm,
}: AnalyzeDialogProps) {
  const defaults = getDefaultRange();
  const [startDate, setStartDate] = useState<Date>(defaults.startDate);
  const [endDate, setEndDate] = useState<Date>(defaults.endDate);
  const [pat, setPat] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (startDate > endDate) {
      setError("Start date must be on or before the end date.");
      return;
    }

    const trimmedPat = pat.trim();
    if (!trimmedPat) {
      setError("Please enter your GitHub personal access token.");
      return;
    }
    if (!validatePatFormat(trimmedPat)) {
      setError(
        "Token format looks invalid. Expected a GitHub PAT (e.g. ghp_... or github_pat_...)."
      );
      return;
    }

    onConfirm({ pat: trimmedPat, startDate, endDate });
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analyze-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="analyze-dialog-title" className="modal-title">
              Configure analysis
            </h2>
            <p className="modal-subtitle">
              Requests run directly from your browser to GitHub.
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="repo-pill">{repoLabel}</div>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <div className="field-label-row">
              <span className="field-label">Date range (UTC)</span>
            </div>
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              onChange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
                setError(null);
              }}
            />
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="pat-input" className="field-label">
                GitHub Personal Access Token
              </label>
            </div>
            <input
              id="pat-input"
              type="password"
              className="text-input"
              value={pat}
              onChange={(e) => {
                setPat(e.target.value);
                setError(null);
              }}
              placeholder="Paste your token (ghp_... or github_pat_...)"
              autoComplete="off"
              spellCheck={false}
            />
            <p className="field-hint">
              Used only for this request and discarded immediately — never saved or retained.
            </p>
          </div>

          {error && <div className="modal-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
