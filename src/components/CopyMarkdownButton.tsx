import { useEffect, useRef, useState } from "react";
import { formatReportMarkdown } from "../markdown";
import type { MarkdownCopyOptions, RepoEvaluationReport } from "../types";

interface CopyMarkdownButtonProps {
  report: RepoEvaluationReport;
}

export function CopyMarkdownButton({ report }: CopyMarkdownButtonProps) {
  const hasDetails =
    report.bucket2.prsHuman.length > 0 ||
    report.bucket2.issuesHuman.length > 0;
  const hasBots =
    report.bucket2.prsBots.length > 0 || report.bucket2.issuesBots.length > 0;

  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [opts, setOpts] = useState<MarkdownCopyOptions>({
    includeMetadata: true,
    includeSummary: true,
    includeDetails: hasDetails,
    includeBots: hasBots,
  });

  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpts({
      includeMetadata: true,
      includeSummary: true,
      includeDetails: hasDetails,
      includeBots: hasBots,
    });
  }, [report, hasDetails, hasBots]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const allSelected =
    opts.includeMetadata &&
    opts.includeSummary &&
    (!hasDetails || opts.includeDetails) &&
    (!hasBots || opts.includeBots);

  const noneSelected =
    !opts.includeMetadata &&
    !opts.includeSummary &&
    (!hasDetails || !opts.includeDetails) &&
    (!hasBots || !opts.includeBots);

  function toggleSelectAll() {
    const next = !allSelected;
    setOpts({
      includeMetadata: next,
      includeSummary: next,
      includeDetails: hasDetails ? next : false,
      includeBots: hasBots ? next : false,
    });
  }

  async function handleCopy() {
    const md = formatReportMarkdown(report, opts);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setOpen(false);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="copy-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="copy-trigger"
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
        <span>{copied ? "Copied" : "Copy Markdown"}</span>
      </button>

      {open && (
        <div className="copy-popover">
          <div className="copy-popover-header">
            <span className="copy-popover-title">Include sections</span>
            <button
              type="button"
              className="select-all-btn"
              onClick={toggleSelectAll}
            >
              {allSelected ? "Clear all" : "Select all"}
            </button>
          </div>

          <label className="copy-option">
            <input
              type="checkbox"
              checked={opts.includeMetadata}
              onChange={(e) =>
                setOpts((p) => ({ ...p, includeMetadata: e.target.checked }))
              }
            />
            <span>Repo metadata &amp; README</span>
          </label>

          <label className="copy-option">
            <input
              type="checkbox"
              checked={opts.includeSummary}
              onChange={(e) =>
                setOpts((p) => ({ ...p, includeSummary: e.target.checked }))
              }
            />
            <span>Executive summary</span>
          </label>

          {hasDetails && (
            <label className="copy-option">
              <input
                type="checkbox"
                checked={opts.includeDetails}
                onChange={(e) =>
                  setOpts((p) => ({ ...p, includeDetails: e.target.checked }))
                }
              />
              <span>PR &amp; issue detail tables</span>
            </label>
          )}

          {hasBots && (
            <label className="copy-option">
              <input
                type="checkbox"
                checked={opts.includeBots}
                onChange={(e) =>
                  setOpts((p) => ({ ...p, includeBots: e.target.checked }))
                }
              />
              <span>Bot activity</span>
            </label>
          )}

          <button
            type="button"
            className="copy-confirm-btn"
            disabled={noneSelected}
            onClick={handleCopy}
          >
            Copy to clipboard
          </button>
        </div>
      )}
    </div>
  );
}
