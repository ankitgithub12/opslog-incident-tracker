/** Previous and next buttons. Shows nothing when everything fits on one page. */
export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1 && page === 1) return null;

  return (
    <nav className="pagination" aria-label="Pages">
      <button
        type="button"
        className="button-outline"
        disabled={page <= 1}
        // Also brings someone back from a page number past the end.
        onClick={() => onChange(Math.max(1, Math.min(page - 1, totalPages)))}
      >
        Previous
      </button>
      <span>
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        className="button-outline"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
