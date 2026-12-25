/** The OpsLog mark: two stops on the incident route. */
export function Logo() {
  return (
    <span className="wordmark">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#fff" />
        <path d="M16 9v14" stroke="#0b5d4b" strokeWidth="2.5" />
        <circle cx="16" cy="9" r="4" fill="#f2b705" />
        <circle cx="16" cy="23" r="4" fill="#0b5d4b" />
      </svg>
      OpsLog
    </span>
  );
}
