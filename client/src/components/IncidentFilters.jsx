export default function IncidentFilters({ filters, users, onChange, onReset }) {
  return (
    <div className="filters-bar">
      <input
        className="input"
        type="text"
        placeholder="Search title, service, description, root cause..."
        value={filters.search}
        onChange={(e) => onChange('search', e.target.value)}
      />

      <select
        className="select"
        value={filters.status}
        onChange={(e) => onChange('status', e.target.value)}
      >
        <option value="">All Statuses</option>
        <option value="open">Open</option>
        <option value="investigating">Investigating</option>
        <option value="resolved">Resolved</option>
      </select>

      <select
        className="select"
        value={filters.severity}
        onChange={(e) => onChange('severity', e.target.value)}
      >
        <option value="">All Severities</option>
        <option value="critical">P1 · Critical</option>
        <option value="high">P2 · High</option>
        <option value="medium">P3 · Medium</option>
        <option value="low">P4 · Low</option>
      </select>

      <select
        className="select"
        value={filters.assignee}
        onChange={(e) => onChange('assignee', e.target.value)}
      >
        <option value="">All Assignees</option>
        <option value="unassigned">Unassigned</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>

      <button type="button" className="btn btn-secondary" onClick={onReset}>
        Reset
      </button>
    </div>
  );
}
