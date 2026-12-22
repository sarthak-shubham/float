export type NavPage = "home" | "help" | "terms";

interface NavbarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  onResetHome: () => void;
}

export function Navbar({ activePage, onNavigate, onResetHome }: NavbarProps) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="brand"
        onClick={onResetHome}
        aria-label="Float Landing"
      >
        <span className="brand-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="8.5" r="3.2" fill="currentColor" />
            <path
              d="M5 17.5C7 15.5 9.5 15.5 12 17C14.5 18.5 17 18.5 19 16.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span>Float</span>
      </button>

      <nav className="nav-links" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-link${activePage === "home" ? " active" : ""}`}
          onClick={() => onNavigate("home")}
        >
          Home
        </button>
        <button
          type="button"
          className={`nav-link${activePage === "help" ? " active" : ""}`}
          onClick={() => onNavigate("help")}
        >
          Help
        </button>
        <button
          type="button"
          className={`nav-link${activePage === "terms" ? " active" : ""}`}
          onClick={() => onNavigate("terms")}
        >
          Terms and Conditions
        </button>
      </nav>

      <div />
    </header>
  );
}
