import { useState } from 'react';
import { Send } from 'lucide-react';

export default function Timeline({ entries = [], onAddNote }) {
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      await onAddNote(message.trim());
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Incident Timeline</h2>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.6rem', marginTop: '0.9rem' }}>
        <input
          className="input"
          placeholder="Post an investigation note, mitigation step, or link..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={submitting || !message.trim()}>
          <Send size={15} />
          Post
        </button>
      </form>

      <div className="timeline-list">
        {[...entries].reverse().map((entry) => (
          <div className="timeline-item" key={entry._id || entry.createdAt}>
            <div className="timeline-meta">
              <strong>{entry.author?.name || 'System'}</strong> ·{' '}
              <span style={{ textTransform: 'capitalize' }}>{entry.type.replace('_', ' ')}</span> ·{' '}
              {new Date(entry.createdAt).toLocaleString()}
            </div>
            <div style={{ fontSize: '0.92rem' }}>{entry.message}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
