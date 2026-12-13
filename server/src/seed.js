const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { User } = require('./models/User');
const { Incident } = require('./models/Incident');

async function seed() {
  try {
    await connectDB(env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Promise.all([User.deleteMany({}), Incident.deleteMany({})]);

    const [adminHash, engHash] = await Promise.all([
      User.hashPassword('Admin@123'),
      User.hashPassword('Engineer@123'),
    ]);

    const [admin, engineer1, engineer2] = await User.create([
      {
        name: 'Aarav Nair',
        email: 'admin@incidentdesk.dev',
        passwordHash: adminHash,
        role: 'admin',
      },
      {
        name: 'Priya Menon',
        email: 'engineer@incidentdesk.dev',
        passwordHash: engHash,
        role: 'engineer',
      },
      {
        name: 'Rohan Verma',
        email: 'sre@incidentdesk.dev',
        passwordHash: engHash,
        role: 'engineer',
      },
    ]);

    const now = Date.now();
    const minutesAgo = (m) => new Date(now - m * 60 * 1000);

    await Incident.create([
      {
        title: 'API Gateway 502 spike in ap-south-1',
        description: 'ALB target group health checks failing intermittently on api-gateway pods after rollout v2.14.3.',
        service: 'api-gateway',
        severity: 'critical',
        status: 'investigating',
        assignee: engineer1._id,
        createdBy: admin._id,
        createdAt: minutesAgo(95),
        timeline: [
          {
            type: 'created',
            message: 'Incident logged for api-gateway and assigned to Priya Menon.',
            author: admin._id,
            newStatus: 'open',
            createdAt: minutesAgo(95),
          },
          {
            type: 'status_change',
            message: 'Status moved from open to investigating — inspecting Envoy upstream timeouts.',
            author: engineer1._id,
            previousStatus: 'open',
            newStatus: 'investigating',
            createdAt: minutesAgo(82),
          },
          {
            type: 'comment',
            message: 'Confirmed memory pressure on 2 of 6 pods. Preparing canary rollback.',
            author: engineer1._id,
            createdAt: minutesAgo(40),
          },
        ],
      },
      {
        title: 'Redis cluster cache eviction storm',
        description: 'Cache hit ratio dropped from 96% to 61%, increasing PostgreSQL read replica latency.',
        service: 'redis-cache',
        severity: 'high',
        status: 'open',
        assignee: engineer2._id,
        createdBy: engineer1._id,
        createdAt: minutesAgo(50),
        timeline: [
          {
            type: 'created',
            message: 'Incident logged for redis-cache and assigned to Rohan Verma.',
            author: engineer1._id,
            newStatus: 'open',
            createdAt: minutesAgo(50),
          },
        ],
      },
      {
        title: 'Webhook delivery queue lag exceeding 5m',
        description: 'SQS consumer throughput degraded after third-party billing endpoint started returning 429s.',
        service: 'webhook-worker',
        severity: 'medium',
        status: 'open',
        assignee: null,
        createdBy: admin._id,
        createdAt: minutesAgo(140),
        timeline: [
          {
            type: 'created',
            message: 'Incident logged for webhook-worker.',
            author: admin._id,
            newStatus: 'open',
            createdAt: minutesAgo(140),
          },
        ],
      },
      {
        title: 'TLS certificate expiry warning on staging ingress',
        description: 'cert-manager ACME renewal failed due to Route53 IAM permission drift.',
        service: 'ingress-controller',
        severity: 'low',
        status: 'investigating',
        assignee: engineer2._id,
        createdBy: engineer2._id,
        createdAt: minutesAgo(260),
        timeline: [
          {
            type: 'created',
            message: 'Incident logged for ingress-controller and assigned to Rohan Verma.',
            author: engineer2._id,
            newStatus: 'open',
            createdAt: minutesAgo(260),
          },
          {
            type: 'status_change',
            message: 'Status moved from open to investigating — reviewing Terraform IAM diff.',
            author: engineer2._id,
            previousStatus: 'open',
            newStatus: 'investigating',
            createdAt: minutesAgo(220),
          },
        ],
      },
      {
        title: 'Auth service JWT verification failures on new EKS nodes',
        description: 'Clock skew on newly provisioned worker nodes caused token `nbf` validation rejections.',
        service: 'auth-service',
        severity: 'critical',
        status: 'resolved',
        assignee: engineer1._id,
        createdBy: admin._id,
        rootCause: 'Chrony NTP daemon was disabled in the updated AMI image, causing ~45s clock drift on new EKS nodes. Fixed AMI packer template and recycled nodes.',
        createdAt: minutesAgo(420),
        resolvedAt: minutesAgo(330),
        timeline: [
          {
            type: 'created',
            message: 'Incident logged for auth-service and assigned to Priya Menon.',
            author: admin._id,
            newStatus: 'open',
            createdAt: minutesAgo(420),
          },
          {
            type: 'status_change',
            message: 'Status moved from open to investigating.',
            author: engineer1._id,
            previousStatus: 'open',
            newStatus: 'investigating',
            createdAt: minutesAgo(405),
          },
          {
            type: 'status_change',
            message: 'Status moved from investigating to resolved — NTP synced and AMI patched.',
            author: engineer1._id,
            previousStatus: 'investigating',
            newStatus: 'resolved',
            createdAt: minutesAgo(330),
          },
        ],
      },
      {
        title: 'Prometheus scrape timeouts on payment-service',
        description: 'Metrics endpoint timed out under peak checkout load due to high-cardinality label.',
        service: 'payment-service',
        severity: 'high',
        status: 'resolved',
        assignee: engineer2._id,
        createdBy: engineer1._id,
        rootCause: 'Unbounded customerId label was accidentally added to HTTP histogram metrics. Removed label and redeployed.',
        createdAt: minutesAgo(780),
        resolvedAt: minutesAgo(720),
        timeline: [
          {
            type: 'created',
            message: 'Incident logged for payment-service and assigned to Rohan Verma.',
            author: engineer1._id,
            newStatus: 'open',
            createdAt: minutesAgo(780),
          },
          {
            type: 'status_change',
            message: 'Status moved from open to investigating.',
            author: engineer2._id,
            previousStatus: 'open',
            newStatus: 'investigating',
            createdAt: minutesAgo(765),
          },
          {
            type: 'status_change',
            message: 'Status moved from investigating to resolved — cardinality fix deployed.',
            author: engineer2._id,
            previousStatus: 'investigating',
            newStatus: 'resolved',
            createdAt: minutesAgo(720),
          },
        ],
      },
    ]);

    console.log('Seed completed successfully.');
    console.log('Admin login:    admin@incidentdesk.dev / Admin@123');
    console.log('Engineer login: engineer@incidentdesk.dev / Engineer@123');
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seed();
