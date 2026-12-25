/** The OpsLog mark: two stops on the incident route. */
export function Logo() {
  return (
    <span className="wordmark">
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#fff" />
        <path d="M18 13.5v9" stroke="#0a4e3c" strokeWidth="2" strokeLinecap="round" />
        <circle cx="18" cy="12.5" r="2.5" fill="#f59e0b" />
        <circle cx="18" cy="23.5" r="2.5" fill="#0a4e3c" />
      </svg>
      OpsLog
    </span>
  );
}
