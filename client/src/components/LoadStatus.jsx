/** What to show in place of content that is loading or failed to load. */
export function LoadStatus({ error, onRetry }) {
  if (!error) {
    return (
      <div className="skeleton" role="status">
        <span className="visually-hidden">Loading…</span>
        <div />
        <div />
        <div />
      </div>
    );
  }
  return (
    <div className="panel page-status">
      <p role="alert">{error.message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
