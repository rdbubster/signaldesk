import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Service from '../models/Service.js';
import Incident from '../models/Incident.js';
import IncidentEvent from '../models/IncidentEvent.js';
import { syncServiceStatus } from '../services/serviceHealthService.js';

dotenv.config();

async function seed() {
  await connectDB();

  await Promise.all([
    IncidentEvent.deleteMany({}),
    Incident.deleteMany({}),
    Service.deleteMany({}),
  ]);

  const userSvc = await Service.create({
    name: 'User Service',
    description: 'Manages customer profiles, KYC metadata, and account preferences.',
    environment: 'Production',
    status: 'Operational',
  });

  const authSvc = await Service.create({
    name: 'Auth Service',
    description: 'Issues JWT access tokens, handles session refresh, and enforces MFA.',
    environment: 'Production',
    status: 'Operational',
    dependencies: [userSvc._id],
  });

  const notificationSvc = await Service.create({
    name: 'Notification Service',
    description: 'Dispatches transactional SMS, email receipts, and webhook retries.',
    environment: 'Production',
    status: 'Operational',
  });

  const paymentSvc = await Service.create({
    name: 'Payment API',
    description: 'Processes UPI, card captures, and settlement ledger entries.',
    environment: 'Production',
    status: 'Degraded',
    dependencies: [authSvc._id, notificationSvc._id],
  });

  const orderSvc = await Service.create({
    name: 'Order Service',
    description: 'Tracks checkout sessions, cart state, and fulfillment transitions.',
    environment: 'Production',
    status: 'Operational',
    dependencies: [paymentSvc._id, userSvc._id],
  });

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);

  // 1. Active Critical Incident
  const inc1 = await Incident.create({
    incidentCode: 'INC-1001',
    title: 'Payment API timeout spikes on UPI capture',
    description:
      'P95 latency crossed 8.4s on /v1/payments/capture. Roughly 14% of requests are timing out at the gateway.',
    service: paymentSvc._id,
    severity: 'Critical',
    status: 'Investigating',
    owner: 'Rahul',
    environment: 'Production',
    createdAt: minsAgo(95),
  });

  await IncidentEvent.insertMany([
    {
      incident: inc1._id,
      eventType: 'CREATED',
      message: 'Incident reported for Payment API with Critical severity.',
      author: 'Rahul',
      createdAt: minsAgo(95),
    },
    {
      incident: inc1._id,
      eventType: 'STATUS_CHANGED',
      message: 'Status moved from Open to Acknowledged. Checking gateway logs.',
      author: 'Rahul',
      metadata: { from: 'Open', to: 'Acknowledged' },
      createdAt: minsAgo(88),
    },
    {
      incident: inc1._id,
      eventType: 'STATUS_CHANGED',
      message: 'Status moved from Acknowledged to Investigating. Suspecting DB connection pool exhaustion.',
      author: 'Rahul',
      metadata: { from: 'Acknowledged', to: 'Investigating' },
      createdAt: minsAgo(70),
    },
    {
      incident: inc1._id,
      eventType: 'NOTE_ADDED',
      message: 'Confirmed active connections pinned at 100/100 during batch settlement cron.',
      author: 'Ananya',
      createdAt: minsAgo(42),
    },
  ]);

  // 2. Active High Incident
  const inc2 = await Incident.create({
    incidentCode: 'INC-1002',
    title: 'Delayed token refresh responses on Auth Service',
    description:
      'Mobile clients are seeing intermittent 502 responses during peak login windows.',
    service: authSvc._id,
    severity: 'High',
    status: 'Acknowledged',
    owner: 'Ananya',
    environment: 'Production',
    createdAt: minsAgo(55),
  });

  await IncidentEvent.insertMany([
    {
      incident: inc2._id,
      eventType: 'CREATED',
      message: 'Incident reported for Auth Service with High severity.',
      author: 'Ananya',
      createdAt: minsAgo(55),
    },
    {
      incident: inc2._id,
      eventType: 'STATUS_CHANGED',
      message: 'Status moved from Open to Acknowledged. Reviewing upstream Redis latency.',
      author: 'Ananya',
      metadata: { from: 'Open', to: 'Acknowledged' },
      createdAt: minsAgo(48),
    },
  ]);

  // 3. Active Medium Incident
  const inc3 = await Incident.create({
    incidentCode: 'INC-1003',
    title: 'Webhook retry queue lag on Notification Service',
    description:
      'Merchant webhook deliveries are delayed by 3 to 4 minutes after a burst of refund events.',
    service: notificationSvc._id,
    severity: 'Medium',
    status: 'Open',
    owner: 'Karthik',
    environment: 'Production',
    createdAt: minsAgo(25),
  });

  await IncidentEvent.create({
    incident: inc3._id,
    eventType: 'CREATED',
    message: 'Incident reported for Notification Service with Medium severity.',
    author: 'Karthik',
    createdAt: minsAgo(25),
  });

  // 4. Resolved Incident with Postmortem
  const inc4 = await Incident.create({
    incidentCode: 'INC-1004',
    title: 'Order Service duplicate checkout creation on retry',
    description:
      'Network retries from mobile clients created duplicate order records when idempotency header was omitted.',
    service: orderSvc._id,
    severity: 'High',
    status: 'Resolved',
    owner: 'Priya',
    environment: 'Production',
    createdAt: minsAgo(480),
    resolvedAt: minsAgo(360),
    postmortem: {
      rootCause: 'Missing unique index on (customerId, clientRequestId) allowed concurrent retries to insert duplicate rows.',
      resolution: 'Added composite unique constraint and enforced mandatory Idempotency-Key header at API middleware.',
      preventiveAction: 'Include idempotency check in API contract test suite before every release.',
      lessonsLearned: 'Client-side retry policies must always be paired with server-side idempotency guards.',
      documentedAt: minsAgo(330),
    },
  });

  await IncidentEvent.insertMany([
    {
      incident: inc4._id,
      eventType: 'CREATED',
      message: 'Incident reported for Order Service with High severity.',
      author: 'Priya',
      createdAt: minsAgo(480),
    },
    {
      incident: inc4._id,
      eventType: 'STATUS_CHANGED',
      message: 'Status moved from Open to Acknowledged.',
      author: 'Priya',
      createdAt: minsAgo(470),
    },
    {
      incident: inc4._id,
      eventType: 'STATUS_CHANGED',
      message: 'Status moved from Acknowledged to Investigating. Tracing duplicate order IDs.',
      author: 'Priya',
      createdAt: minsAgo(445),
    },
    {
      incident: inc4._id,
      eventType: 'STATUS_CHANGED',
      message: 'Status moved from Investigating to Resolved. Hotfix deployed and duplicates reconciled.',
      author: 'Priya',
      createdAt: minsAgo(360),
    },
    {
      incident: inc4._id,
      eventType: 'POSTMORTEM_SAVED',
      message: 'Postmortem recorded. Root cause: Missing unique index on (customerId, clientRequestId).',
      author: 'Priya',
      createdAt: minsAgo(330),
    },
  ]);

  // 5. Resolved Low Incident
  const inc5 = await Incident.create({
    incidentCode: 'INC-1005',
    title: 'Profile avatar upload returning 413 for valid PNGs',
    description: 'Nginx body limit was reset to 1MB after staging config sync.',
    service: userSvc._id,
    severity: 'Low',
    status: 'Resolved',
    owner: 'Vikram',
    environment: 'Staging',
    createdAt: minsAgo(720),
    resolvedAt: minsAgo(680),
    postmortem: {
      rootCause: 'Ingress annotation for max-body-size was overwritten during config cleanup.',
      resolution: 'Restored 5MB limit and verified upload tests.',
      preventiveAction: 'Pin ingress limits in shared base template.',
      lessonsLearned: 'Verify staging ingress diffs before applying.',
      documentedAt: minsAgo(660),
    },
  });

  await IncidentEvent.create({
    incident: inc5._id,
    eventType: 'CREATED',
    message: 'Incident reported for User Service with Low severity.',
    author: 'Vikram',
    createdAt: minsAgo(720),
  });

  for (const svc of [userSvc, authSvc, notificationSvc, paymentSvc, orderSvc]) {
    await syncServiceStatus(svc._id);
  }

  console.log('Seed complete: 5 services and 5 incidents inserted.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
