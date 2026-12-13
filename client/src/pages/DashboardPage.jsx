import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchDashboardStats, fetchIncidents } from '../api/incident.api';
import StatsCards from '../components/StatsCards';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchDashboardStats(controller.signal),
      fetchIncidents({ page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }, controller.signal),
    ])
      .then(([statsData, listData]) => {
        setStats(statsData);
        setRecent(listData.data);
      })
      .catch((err) => {
        if (err.name !== 'CanceledError') {
          setError(err.response?.data?.message || 'Failed to load dashboard');
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading operational metrics...</p>;
  if (error) return <div className="alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Operations Dashboard</h1>
          <p>Live production incident posture and Mean Time To Resolve (MTTR)</p>
        </div>
        <Link to="/incidents" className="btn btn-primary">
          View All Incidents <ArrowRight size={15} />
        </Link>
      </div>

      {stats && <StatsCards stats={stats} />}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Recent Incidents</h2>
          <Link to="/incidents" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>
            Manage queue
          </Link>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Service</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No incidents logged yet.
                  </td>
                </tr>
              ) : (
                recent.map((item) => (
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
