import { useState } from 'react';
import { X } from 'lucide-react';

export default function IncidentFormModal({ initialData = null, users = [], onClose, onSubmit }) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState({
    title: initialData?.title || '',
    service: initialData?.service || '',
    severity: initialData?.severity || 'high',
    assignee: initialData?.assignee?._id || initialData?.assignee || '',
    description: initialData?.description || '',
    rootCause: initialData?.rootCause || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        service: form.service.trim(),
        severity: form.severity,
        assignee: form.assignee || null,
        description: form.description.trim(),
        ...(isEditing ? { rootCause: form.rootCause.trim() } : {}),
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save incident');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: '1.15rem' }}>{isEditing ? 'Edit Incident' : 'Log Production Incident'}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="inc-title">Incident Title *</label>
            <input
              id="inc-title"
              className="input"
              required
              minLength={3}
              placeholder="e.g., API Gateway 502 spike in ap-south-1"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="inc-service">Affected Service *</label>
              <input
                id="inc-service"
                className="input"
                required
                minLength={2}
                placeholder="e.g., auth-service"
                value={form.service}
                onChange={(e) => handleChange('service', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="inc-severity">Severity *</label>
              <select
                id="inc-severity"
                className="select"
                value={form.severity}
                onChange={(e) => handleChange('severity', e.target.value)}
              >
                <option value="critical">P1 · Critical</option>
                <option value="high">P2 · High</option>
                <option value="medium">P3 · Medium</option>
                <option value="low">P4 · Low</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="inc-assignee">Assignee</label>
            <select
              id="inc-assignee"
              className="select"
              value={form.assignee}
              onChange={(e) => handleChange('assignee', e.target.value)}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="inc-desc">Description / Impact</label>
            <textarea
              id="inc-desc"
              className="textarea"
              rows={3}
              placeholder="Describe customer impact, alerts triggered, or initial observations..."
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
            />
          </div>

          {isEditing && (
            <div className="form-group">
              <label htmlFor="inc-rootcause">Root Cause</label>
              <textarea
                id="inc-rootcause"
                className="textarea"
                rows={3}
                placeholder="Document technical root cause and remediation..."
                value={form.rootCause}
                onChange={(e) => handleChange('rootCause', e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
