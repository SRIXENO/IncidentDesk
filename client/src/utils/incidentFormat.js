export function formatDurationMinutes(minutes) {
  if (!minutes || minutes <= 0) return '< 1m';
  const totalMins = Math.round(minutes);
  const days = Math.floor(totalMins / 1440);
  const hrs = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;

  if (days > 0) return `${days}d ${hrs}h`;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function formatElapsedSince(startDate, endDate = null) {
  if (!startDate) return '';
  const start = new Date(startDate).getTime();
  const end = endDate ? new Date(endDate).getTime() : Date.now();
  const diffMins = Math.max(0, (end - start) / 60000);
  return formatDurationMinutes(diffMins);
}

export function buildPostmortemMarkdown(incident) {
  const duration = incident.resolvedAt
    ? formatElapsedSince(incident.createdAt, incident.resolvedAt)
    : 'In Progress';

  const timelineLines = (incident.timeline || [])
    .map((entry) => {
      const time = new Date(entry.createdAt).toISOString();
      const author = entry.author?.name || 'System';
      const typeLabel = (entry.type || 'update').replace('_', ' ').toUpperCase();
      return `- **${time}** — [${typeLabel}] **${author}**: ${entry.message}`;
    })
    .join('\n');

  return `# Incident Postmortem: ${incident.title}

| Field | Value |
| :--- | :--- |
| **Incident ID** | \`${incident._id}\` |
| **Affected Service** | \`${incident.service}\` |
| **Severity** | ${incident.severity.toUpperCase()} |
| **Final Status** | ${incident.status.toUpperCase()} |
| **Assignee** | ${incident.assignee?.name || 'Unassigned'} |
| **Reported By** | ${incident.createdBy?.name || 'Unknown'} |
| **Detected At (UTC)** | ${new Date(incident.createdAt).toISOString()} |
| **Resolved At (UTC)** | ${incident.resolvedAt ? new Date(incident.resolvedAt).toISOString() : 'N/A'} |
| **Time to Resolve (TTR)** | ${duration} |

---

## Summary & Customer Impact

${incident.description || '_No impact description recorded._'}

---

## Root Cause & Remediation

${incident.rootCause || '_No root cause recorded._'}

---

## Incident Timeline

${timelineLines || '_No timeline entries recorded._'}
`;
}

export function downloadMarkdownFile(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
