import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Download, Edit3, Play, Trash2 } from 'lucide-react';
import {
  addTimelineEntryRequest,
  deleteIncidentRequest,
  fetchIncidentById,
  updateIncidentRequest,
} from '../api/incident.api';
import { fetchUsers } from '../api/auth.api';
import { useAuth } from '../context/AuthContext';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import Timeline from '../components/Timeline';
import IncidentFormModal from '../components/IncidentFormModal';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';
import {
  buildPostmortemMarkdown,
  downloadMarkdownFile,
  formatElapsedSince,
} from '../utils/incidentFormat';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  // Resolution state when moving Investigating -> Resolved
  const [rootCauseInput, setRootCauseInput] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    Promise.all([fetchIncidentById(id, controller.signal), fetchUsers()])
      .then(([incData, usersData]) => {
        setIncident(incData);
        setRootCauseInput(incData.rootCause || '');
        setUsers(usersData);
      })
      .catch((err) => {
        if (err.name !== 'CanceledError') {
          setError(err.response?.data?.message || 'Failed to load incident');
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [id]);

  const handleTransition = async (nextStatus) => {
    setActionError('');
    setUpdatingStatus(true);
    try {
      const payload = {
        status: nextStatus,
        ...(statusNote.trim() ? { statusNote: statusNote.trim() } : {}),
        ...(nextStatus === 'resolved' ? { rootCause: rootCauseInput.trim() } : {}),
      };
      const updated = await updateIncidentRequest(id, payload);
      setIncident(updated);
      setStatusNote('');
      setToast({
        type: 'success',
        message: `Incident moved to ${nextStatus}.`,
      });
    } catch (err) {
      setActionError(err.response?.data?.message || 'Status transition failed');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleEdit = async (payload) => {
    const updated = await updateIncidentRequest(id, payload);
    setIncident(updated);
    setRootCauseInput(updated.rootCause || '');
    setToast({ type: 'success', message: 'Incident details updated.' });
  };

  const handleAddNote = async (message) => {
    const updated = await addTimelineEntryRequest(id, message);
    setIncident(updated);
    setToast({ type: 'success', message: 'Timeline update posted.' });
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteIncidentRequest(id);
      navigate('/incidents');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Delete failed');
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportPostmortem = () => {
    if (!incident) return;
    const slug = incident.service.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const md = buildPostmortemMarkdown(incident);
    downloadMarkdownFile(`postmortem-${slug}-${incident._id.slice(-6)}.md`, md);
    setToast({ type: 'success', message: 'Postmortem Markdown exported.' });
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading incident details...</p>;
  if (error) return <div className="alert-error">{error}</div>;
  if (!incident) return null;

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div style={{ marginBottom: '1rem' }}>
        <Link to="/incidents" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          <ArrowLeft size={15} /> Back to Incidents
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span className="service-tag">{incident.service}</span>
            <span className={`elapsed-pill ${incident.status === 'resolved' ? 'elapsed-resolved' : ''}`}>
              <Clock size={12} />
              {incident.status === 'resolved'
                ? `Resolved in ${formatElapsedSince(incident.createdAt, incident.resolvedAt)}`
                : `Active for ${formatElapsedSince(incident.createdAt)}`}
            </span>
          </div>
          <h1>{incident.title}</h1>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {incident.status === 'resolved' && (
            <button type="button" className="btn btn-secondary" onClick={handleExportPostmortem}>
              <Download size={15} /> Export Postmortem (.md)
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(true)}>
            <Edit3 size={15} /> Edit
          </button>
          {isAdmin && (
            <button type="button" className="btn btn-danger" onClick={() => setShowDeleteModal(true)}>
              <Trash2 size={15} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.6rem' }}>Description &amp; Impact</h2>
            <p style={{ color: incident.description ? 'var(--text)' : 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
              {incident.description || 'No description provided.'}
            </p>

            {incident.rootCause && (
              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '0.95rem', color: 'var(--resolved)', marginBottom: '0.4rem' }}>
                  Recorded Root Cause
                </h3>
                <p style={{ whiteSpace: 'pre-wrap' }}>{incident.rootCause}</p>
              </div>
            )}
          </div>

          <Timeline entries={incident.timeline} onAddNote={handleAddNote} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.5rem' }}>Workflow Progression</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Enforced path: Open → Investigating → Resolved
            </p>

            {actionError && (
              <div className="alert-error" style={{ marginTop: '0.75rem' }}>
                {actionError}
              </div>
            )}

            {incident.status === 'open' && (
              <div style={{ marginTop: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="wf-note">Investigation Note (optional)</label>
                  <input
                    id="wf-note"
                    className="input"
                    placeholder="e.g., Checking CloudWatch logs..."
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={updatingStatus}
                  onClick={() => handleTransition('investigating')}
                >
                  <Play size={15} /> Start Investigation
                </button>
              </div>
            )}

            {incident.status === 'investigating' && (
              <div style={{ marginTop: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="wf-rc">Root Cause * (required to resolve)</label>
                  <textarea
                    id="wf-rc"
                    className="textarea"
                    rows={3}
                    placeholder="Explain what caused the outage and how it was mitigated..."
                    value={rootCauseInput}
                    onChange={(e) => setRootCauseInput(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={updatingStatus || rootCauseInput.trim().length < 3}
                  onClick={() => handleTransition('resolved')}
                >
                  <CheckCircle2 size={15} /> Mark as Resolved
                </button>
              </div>
            )}

            {incident.status === 'resolved' && (
              <p style={{ marginTop: '0.9rem', fontSize: '0.88rem', color: 'var(--resolved)' }}>
                Resolved on {incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : 'N/A'}.
              </p>
            )}
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.8rem' }}>Metadata</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Assignee: </span>
                <strong>{incident.assignee?.name || 'Unassigned'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Reported By: </span>
                <strong>{incident.createdBy?.name || 'Unknown'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Created: </span>
                <span>{new Date(incident.createdAt).toLocaleString()}</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Last Updated: </span>
                <span>{new Date(incident.updatedAt).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <IncidentFormModal
          initialData={incident}
          users={users}
          onClose={() => setShowEditModal(false)}
          onSubmit={handleEdit}
        />
      )}

      {showDeleteModal && (
        <ConfirmModal
          title="Delete Incident"
          message={`Permanently delete "${incident.title}"? This action cannot be undone.`}
          confirmLabel="Delete Incident"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setShowDeleteModal(false)}
        />
      )}
    </div>
  );
}
