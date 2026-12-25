/** What to show in place of content that is loading or failed to load. */
export function LoadStatus({ error, onRetry }) {
  if (!error) return <p className="page-status">Loading…</p>;
  return (
    <div className="page-status">
      <p role="alert">{error.message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
