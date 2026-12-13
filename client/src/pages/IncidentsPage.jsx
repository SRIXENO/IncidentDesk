import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Plus, Trash2 } from 'lucide-react';
import {
  createIncidentRequest,
  deleteIncidentRequest,
  fetchIncidents,
} from '../api/incident.api';
import { fetchUsers } from '../api/auth.api';
import { useAuth } from '../context/AuthContext';
import IncidentFilters from '../components/IncidentFilters';
import IncidentFormModal from '../components/IncidentFormModal';
import Pagination from '../components/Pagination';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';
import { formatElapsedSince } from '../utils/incidentFormat';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  severity: '',
  assignee: '',
  page: 1,
  limit: 8,
};

export default function IncidentsPage() {
  const { isAdmin } = useAuth();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  // Debounce search text by 300ms to prevent excessive API requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    fetchUsers().then(setUsers).catch(() => {});
  }, []);

  const loadIncidents = useCallback(
    (signal) => {
      setLoading(true);
      setError('');
      return fetchIncidents(
        {
          search: debouncedSearch,
          status: filters.status,
          severity: filters.severity,
          assignee: filters.assignee,
          page: filters.page,
          limit: filters.limit,
        },
        signal
      )
        .then((res) => {
          setIncidents(res.data);
          setPagination(res.pagination);
        })
        .catch((err) => {
          if (err.name !== 'CanceledError') {
            setError(err.response?.data?.message || 'Failed to fetch incidents');
          }
        })
        .finally(() => setLoading(false));
    },
    [debouncedSearch, filters.status, filters.severity, filters.assignee, filters.page, filters.limit]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadIncidents(controller.signal);
    return () => controller.abort();
  }, [loadIncidents]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1,
    }));
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleCreate = async (payload) => {
    await createIncidentRequest(payload);
    setToast({ type: 'success', message: 'Production incident logged.' });
    await loadIncidents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteIncidentRequest(deleteTarget._id);
      setDeleteTarget(null);
      setToast({ type: 'success', message: 'Incident deleted.' });
      await loadIncidents();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="page-header">
        <div>
          <h1>Incidents</h1>
          <p>Track, triage, and resolve production issues across services</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus size={16} />
          Log Incident
        </button>
      </div>

      <IncidentFilters
        filters={filters}
        users={users}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Incident</th>
                <th>Service</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Duration / Age</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading incidents...
                  </td>
                </tr>
              ) : incidents.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No incidents match the current filters.
                  </td>
                </tr>
              ) : (
                incidents.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <Link to={`/incidents/${item._id}`} style={{ fontWeight: 500, color: '#93c5fd' }}>
                        {item.title}
                      </Link>
                    </td>
                    <td>
                      <span className="service-tag">{item.service}</span>
                    </td>
                    <td><SeverityBadge severity={item.severity} /></td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>{item.assignee?.name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                    <td>
                      <span className={`elapsed-pill ${item.status === 'resolved' ? 'elapsed-resolved' : ''}`}>
                        <Clock size={12} />
                        {item.status === 'resolved'
                          ? `TTR ${formatElapsedSince(item.createdAt, item.resolvedAt)}`
                          : `Open ${formatElapsedSince(item.createdAt)}`}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete incident (Admin only)"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          pagination={pagination}
          onPageChange={(page) => handleFilterChange('page', page)}
        />
      </div>

      {showCreateModal && (
        <IncidentFormModal
          users={users}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Delete Incident"
          message={`Permanently delete "${deleteTarget.title}"? This action cannot be undone.`}
          confirmLabel="Delete Incident"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
