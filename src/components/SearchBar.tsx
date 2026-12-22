import type { FormEvent } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  compact?: boolean;
  error?: string | null;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  compact = false,
  error,
}: SearchBarProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <>
      <form
        className={`search-form${compact ? " compact" : ""}`}
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          className="search-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste a GitHub repository URL"
          aria-label="GitHub repository URL or owner/repo"
        />
        <button
          type="submit"
          className="search-submit"
          aria-label="Analyze repository"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        </button>
      </form>
      {error && <p className="inline-error">{error}</p>}
    </>
  );
}
