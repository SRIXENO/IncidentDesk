import { AlertOctagon, CheckCircle2, Clock, Flame, Server } from 'lucide-react';
import { formatDurationMinutes } from '../utils/incidentFormat';

export default function StatsCards({ stats }) {
  const severityRows = [
    { key: 'critical', label: 'P1 Critical', color: 'var(--critical)' },
    { key: 'high', label: 'P2 High', color: 'var(--high)' },
    { key: 'medium', label: 'P3 Medium', color: 'var(--medium)' },
    { key: 'low', label: 'P4 Low', color: 'var(--low)' },
  ];

  const maxSevCount = Math.max(
    1,
    ...severityRows.map((row) => stats.openBySeverity?.[row.key] || 0)
  );

  const topServices = stats.topAffectedServices || [];

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">
            <span>Active Incidents</span>
            <Flame size={16} color="var(--critical)" />
          </div>
          <div className="stat-value">{stats.activeIncidents}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Open / Triage</span>
            <AlertOctagon size={16} color="var(--high)" />
          </div>
          <div className="stat-value">{stats.statusCounts?.open ?? 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Resolved Total</span>
            <CheckCircle2 size={16} color="var(--resolved)" />
          </div>
          <div className="stat-value">{stats.statusCounts?.resolved ?? 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Avg Resolution (MTTR)</span>
            <Clock size={16} color="var(--accent)" />
          </div>
          <div className="stat-value">
            {stats.avgResolutionMinutes > 0 ? formatDurationMinutes(stats.avgResolutionMinutes) : '0m'}
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid">
        <div className="card">
          <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Open Incidents by Severity</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Active incidents currently in Open or Investigating state
          </p>

          <div className="severity-bars">
            {severityRows.map((row) => {
              const count = stats.openBySeverity?.[row.key] || 0;
              const widthPct = Math.round((count / maxSevCount) * 100);
              return (
                <div className="bar-row" key={row.key}>
                  <span>{row.label}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${count > 0 ? Math.max(8, widthPct) : 0}%`,
                        background: row.color,
                      }}
                    />
                  </div>
                  <strong style={{ textAlign: 'right', fontFamily: 'JetBrains Mono, monospace' }}>
                    {count}
                  </strong>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Top Affected Services</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Services with the highest active outage count
              </p>
            </div>
            <Server size={18} color="var(--text-muted)" />
          </div>

          {topServices.length === 0 ? (
            <p style={{ marginTop: '1.25rem', fontSize: '0.88rem', color: 'var(--resolved)' }}>
              All services healthy — zero active incidents.
            </p>
          ) : (
            <div className="top-services-list">
              {topServices.map((svc) => (
                <div className="top-service-row" key={svc.service}>
                  <span className="service-tag">{svc.service}</span>
                  <span className="service-count-pill">
                    {svc.activeCount} active
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
