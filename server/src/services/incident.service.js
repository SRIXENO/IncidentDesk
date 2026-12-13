const { Incident } = require('../models/Incident');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');

// Strict finite state machine: Open -> Investigating -> Resolved
const ALLOWED_TRANSITIONS = Object.freeze({
  open: ['investigating'],
  investigating: ['resolved'],
  resolved: [],
});

const USER_PUBLIC_FIELDS = 'name email role';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateStatusTransition(currentStatus, nextStatus) {
  if (!nextStatus || nextStatus === currentStatus) return;

  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    const allowedText = allowed.length > 0 ? allowed.join(', ') : 'none (terminal state)';
    throw new ApiError(
      400,
      `Invalid status transition from '${currentStatus}' to '${nextStatus}'. Allowed next status: ${allowedText}.`
    );
  }
}

async function verifyAssigneeExists(assigneeId) {
  if (!assigneeId) return null;
  const user = await User.findById(assigneeId).select('_id name').lean();
  if (!user) {
    throw new ApiError(400, 'Assigned user does not exist');
  }
  return user;
}

async function createIncident(payload, currentUser) {
  const assigneeUser = await verifyAssigneeExists(payload.assignee);

  const initialTimeline = [
    {
      type: 'created',
      message: assigneeUser
        ? `Incident logged for ${payload.service} and assigned to ${assigneeUser.name}.`
        : `Incident logged for ${payload.service}.`,
      author: currentUser._id,
      previousStatus: null,
      newStatus: 'open',
    },
  ];

  const incident = await Incident.create({
    title: payload.title,
    description: payload.description || '',
    service: payload.service,
    severity: payload.severity,
    status: 'open',
    assignee: payload.assignee || null,
    createdBy: currentUser._id,
    timeline: initialTimeline,
  });

  return getIncidentById(incident._id);
}

async function listIncidents(query) {
  const {
    search,
    status,
    severity,
    service,
    assignee,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = query;

  const filter = {};

  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = new RegExp(escapeRegex(service), 'i');

  if (assignee === 'unassigned') {
    filter.assignee = null;
  } else if (assignee) {
    filter.assignee = assignee;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: safeRegex },
      { service: safeRegex },
      { description: safeRegex },
      { rootCause: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const sortDirection = sortOrder === 'asc' ? 1 : -1;

  // Exclude timeline array from list payloads for optimal bandwidth & query speed
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline')
      .populate('assignee', USER_PUBLIC_FIELDS)
      .populate('createdBy', USER_PUBLIC_FIELDS)
      .sort({ [sortBy]: sortDirection, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    data: items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

async function getIncidentById(id) {
  const incident = await Incident.findById(id)
    .populate('assignee', USER_PUBLIC_FIELDS)
    .populate('createdBy', USER_PUBLIC_FIELDS)
    .populate('timeline.author', USER_PUBLIC_FIELDS)
    .lean();

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  return incident;
}

async function updateIncident(id, payload, currentUser) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const previousStatus = incident.status;
  const previousAssignee = incident.assignee ? incident.assignee.toString() : null;

  // 1. Validate workflow transition if status is changing
  if (payload.status && payload.status !== previousStatus) {
    validateStatusTransition(previousStatus, payload.status);
  }

  // 2. Require a root cause before resolving an incident
  const effectiveRootCause =
    payload.rootCause !== undefined ? payload.rootCause.trim() : (incident.rootCause || '').trim();

  if (payload.status === 'resolved' && effectiveRootCause.length < 3) {
    throw new ApiError(
      400,
      'A root cause summary (at least 3 characters) is required when resolving an incident'
    );
  }

  // 3. Validate assignee if provided
  let nextAssigneeUser = null;
  if (payload.assignee !== undefined && payload.assignee !== null) {
    nextAssigneeUser = await verifyAssigneeExists(payload.assignee);
  }

  const changedFields = [];
  if (payload.title !== undefined && payload.title !== incident.title) {
    incident.title = payload.title;
    changedFields.push('title');
  }
  if (payload.description !== undefined && payload.description !== incident.description) {
    incident.description = payload.description;
    changedFields.push('description');
  }
  if (payload.service !== undefined && payload.service !== incident.service) {
    incident.service = payload.service;
    changedFields.push('service');
  }
  if (payload.severity !== undefined && payload.severity !== incident.severity) {
    incident.severity = payload.severity;
    changedFields.push(`severity (${payload.severity})`);
  }
  if (payload.rootCause !== undefined && payload.rootCause !== incident.rootCause) {
    incident.rootCause = payload.rootCause;
    changedFields.push('root cause');
  }

  // Track assignee changes in timeline
  if (payload.assignee !== undefined) {
    const nextAssigneeId = payload.assignee ? payload.assignee.toString() : null;
    if (nextAssigneeId !== previousAssignee) {
      incident.assignee = payload.assignee || null;
      incident.timeline.push({
        type: 'assignment',
        message: nextAssigneeUser
          ? `Assigned incident to ${nextAssigneeUser.name}.`
          : 'Cleared incident assignee.',
        author: currentUser._id,
      });
    }
  }

  // Track status change in timeline and stamp resolvedAt
  if (payload.status && payload.status !== previousStatus) {
    incident.status = payload.status;
    if (payload.status === 'resolved') {
      incident.resolvedAt = new Date();
    }
    const noteSuffix = payload.statusNote ? ` — ${payload.statusNote}` : '';
    incident.timeline.push({
      type: 'status_change',
      message: `Status moved from ${previousStatus} to ${payload.status}${noteSuffix}.`,
      author: currentUser._id,
      previousStatus,
      newStatus: payload.status,
    });
  } else if (changedFields.length > 0) {
    incident.timeline.push({
      type: 'updated',
      message: `Updated ${changedFields.join(', ')}.`,
      author: currentUser._id,
    });
  }

  await incident.save();
  return getIncidentById(incident._id);
}

async function addTimelineEntry(id, { message }, currentUser) {
  const incident = await Incident.findByIdAndUpdate(
    id,
    {
      $push: {
        timeline: {
          type: 'comment',
          message,
          author: currentUser._id,
        },
      },
    },
    { new: true }
  )
    .populate('assignee', USER_PUBLIC_FIELDS)
    .populate('createdBy', USER_PUBLIC_FIELDS)
    .populate('timeline.author', USER_PUBLIC_FIELDS)
    .lean();

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  return incident;
}

async function deleteIncident(id) {
  const deleted = await Incident.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new ApiError(404, 'Incident not found');
  }
  return { id: deleted._id.toString() };
}

async function getDashboardStats() {
  // Single MongoDB round-trip via $facet for all dashboard metrics
  const [result] = await Incident.aggregate([
    {
      $facet: {
        openBySeverity: [
          { $match: { status: { $in: ['open', 'investigating'] } } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        statusCounts: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ],
        resolutionMetrics: [
          { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
          {
            $project: {
              resolutionMinutes: {
                $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000],
              },
            },
          },
          {
            $group: {
              _id: null,
              avgResolutionMinutes: { $avg: '$resolutionMinutes' },
              resolvedCount: { $sum: 1 },
            },
          },
        ],
        topServices: [
          { $match: { status: { $in: ['open', 'investigating'] } } },
          { $group: { _id: '$service', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 },
        ],
      },
    },
  ]);

  const severityMap = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const row of result.openBySeverity) {
    if (severityMap[row._id] !== undefined) {
      severityMap[row._id] = row.count;
    }
  }

  const statusMap = { open: 0, investigating: 0, resolved: 0 };
  for (const row of result.statusCounts) {
    if (statusMap[row._id] !== undefined) {
      statusMap[row._id] = row.count;
    }
  }

  const resolutionRow = result.resolutionMetrics[0];
  const avgResolutionMinutes = resolutionRow
    ? Math.round(resolutionRow.avgResolutionMinutes * 10) / 10
    : 0;

  return {
    openBySeverity: severityMap,
    statusCounts: statusMap,
    totalIncidents: statusMap.open + statusMap.investigating + statusMap.resolved,
    activeIncidents: statusMap.open + statusMap.investigating,
    avgResolutionMinutes,
    topAffectedServices: result.topServices.map((s) => ({
      service: s._id,
      activeCount: s.count,
    })),
  };
}

module.exports = {
  ALLOWED_TRANSITIONS,
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  addTimelineEntry,
  deleteIncident,
  getDashboardStats,
};
