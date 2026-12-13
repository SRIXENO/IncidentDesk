export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.total === 0) return null;

  return (
    <div className="pagination">
      <span>
        Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> (
        {pagination.total} total)
      </span>

      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!pagination.hasPrevPage}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!pagination.hasNextPage}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
