const LABELS = {
  critical: 'P1 · Critical',
  high: 'P2 · High',
  medium: 'P3 · Medium',
  low: 'P4 · Low',
};

export default function SeverityBadge({ severity }) {
  return <span className={`badge sev-${severity}`}>{LABELS[severity] || severity}</span>;
}
