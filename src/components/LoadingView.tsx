import { useEffect, useState } from "react";

const LOADING_QUIPS = [
  "Doing a postmortem of the repo...",
  "Finding the best detectives for the work...",
  "Dusting off recent pull requests...",
  "Separating bot noise from human contributors...",
  "Measuring maintainer response times...",
  "Scanning for unclaimed, actionable issues...",
];

interface LoadingViewProps {
  repoLabel: string;
  progressText: string;
}

export function LoadingView({ repoLabel, progressText }: LoadingViewProps) {
  const [quipIndex, setQuipIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setQuipIndex((prev) => (prev + 1) % LOADING_QUIPS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <main className="loading-container">
      <div className="loading-card">
        <div className="loading-repo">{repoLabel}</div>
        <div className="progress-track" role="progressbar" aria-busy="true">
          <div className="progress-bar-indeterminate" />
        </div>
        <p className="loading-quip">{LOADING_QUIPS[quipIndex]}</p>
        <p className="loading-detail">{progressText}</p>
      </div>
    </main>
  );
}
