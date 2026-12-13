const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'IncidentDesk API',
    version: '2.0.0',
    description:
      'DevOps Incident Tracking REST API with JWT RBAC (admin/engineer), strict workflow state machine (open -> investigating -> resolved), audit timelines, and MongoDB $facet dashboard analytics.',
  },
  servers: [
    {
      url: '/api',
      description: 'Active API Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          requestId: { type: 'string', example: '7c9e6679-7425-40de-944b-e07fc1f90ae7' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@incidentdesk.dev' },
          password: { type: 'string', example: 'Admin@123' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Priya Menon' },
          email: { type: 'string', format: 'email', example: 'priya@incidentdesk.dev' },
          password: { type: 'string', minLength: 8, example: 'Engineer@123' },
          role: { type: 'string', enum: ['admin', 'engineer'], default: 'engineer' },
        },
      },
      CreateIncidentRequest: {
        type: 'object',
        required: ['title', 'service', 'severity'],
        properties: {
          title: { type: 'string', example: 'API Gateway 502 spike in ap-south-1' },
          service: { type: 'string', example: 'api-gateway' },
          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'], example: 'critical' },
          description: { type: 'string', example: 'ALB health checks failing after v2.14.3 rollout.' },
          assignee: { type: 'string', nullable: true, example: null },
        },
      },
      UpdateIncidentRequest: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          service: { type: 'string' },
          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
          status: {
            type: 'string',
            enum: ['open', 'investigating', 'resolved'],
            description: 'Enforced state machine: open -> investigating -> resolved only.',
          },
          assignee: { type: 'string', nullable: true },
          description: { type: 'string' },
          rootCause: {
            type: 'string',
            description: 'Required (min 3 chars) when transitioning status to resolved.',
          },
          statusNote: { type: 'string', description: 'Optional timeline note for status changes.' },
        },
      },
      TimelineNoteRequest: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', example: 'Rolled back canary pods to v2.14.2.' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'API & MongoDB readiness probe',
        responses: {
          200: { description: 'Service healthy and database connected' },
          503: { description: 'Service degraded (database disconnected)' },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new admin or engineer account',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } },
          },
        },
        responses: {
          201: { description: 'Account created with JWT token' },
          409: { description: 'Email already registered' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate and obtain a JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          200: { description: 'Authenticated successfully' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Fetch current authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Current user profile' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/auth/users': {
      get: {
        tags: ['Auth'],
        summary: 'List team members for incident assignment',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of users' },
        },
      },
    },
    '/incidents/stats': {
      get: {
        tags: ['Dashboard'],
        summary: 'Single-query $facet operational metrics (severity breakdown, MTTR, top services)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Aggregated operational statistics' },
        },
      },
    },
    '/incidents': {
      get: {
        tags: ['Incidents'],
        summary: 'List incidents with search, filters, sorting, and pagination',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['open', 'investigating', 'resolved'] } },
          { name: 'severity', in: 'query', schema: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] } },
          { name: 'service', in: 'query', schema: { type: 'string' } },
          { name: 'assignee', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 50 } },
        ],
        responses: {
          200: { description: 'Paginated incident list (lean projection without timeline)' },
        },
      },
      post: {
        tags: ['Incidents'],
        summary: 'Log a new production incident (initial status: open)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CreateIncidentRequest' } },
          },
        },
        responses: {
          201: { description: 'Incident created with initial timeline entry' },
          400: { description: 'Validation error' },
        },
      },
    },
    '/incidents/{id}': {
      get: {
        tags: ['Incidents'],
        summary: 'Get full incident details including audit timeline',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Incident details' },
          404: { description: 'Incident not found' },
        },
      },
      patch: {
        tags: ['Incidents'],
        summary: 'Update incident metadata or advance workflow status',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/UpdateIncidentRequest' } },
          },
        },
        responses: {
          200: { description: 'Incident updated' },
          400: { description: 'Invalid status transition or missing rootCause on resolve' },
        },
      },
      delete: {
        tags: ['Incidents'],
        summary: 'Permanently delete an incident (Admin role required)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Incident deleted' },
          403: { description: 'Forbidden — Admin role required' },
        },
      },
    },
    '/incidents/{id}/timeline': {
      post: {
        tags: ['Incidents'],
        summary: 'Append an engineer update note to the incident timeline',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/TimelineNoteRequest' } },
          },
        },
        responses: {
          201: { description: 'Timeline entry added' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
