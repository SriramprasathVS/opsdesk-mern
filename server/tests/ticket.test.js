const { describe, test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Ticket = require('../models/Ticket');

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/opsdesk_test';

describe('OpsDesk Tickets API', () => {
  before(async () => {
    if (mongoose.connection.readyState === 1) return;
    if (mongoose.connection.readyState === 2) {
      await mongoose.connection.asPromise();
      return;
    }
    await mongoose.connect(TEST_MONGO_URI);
  });

  beforeEach(async () => {
    await Ticket.deleteMany({});
  });

  after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.dropDatabase();
    }
    await mongoose.disconnect();
  });

  test('POST /api/tickets creates a ticket with auto-calculated slaDueAt', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .send({
        title: 'Payment webhook timeout',
        description: 'Stripe webhook returns 504 on checkout completion',
        category: 'Bug',
        priority: 'Critical',
        assignee: 'Sriram',
      });

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.title, 'Payment webhook timeout');
    assert.equal(res.body.status, 'Open');
    assert.ok(res.body.slaDueAt);

    const diffHours =
      (new Date(res.body.slaDueAt) - new Date(res.body.createdAt)) /
      (1000 * 60 * 60);
    assert.equal(Math.round(diffHours), 4);
  });

  test('POST /api/tickets rejects invalid payload with 400 validation errors', async () => {
    const res = await request(app).post('/api/tickets').send({
      title: '',
      category: 'InvalidCategory',
    });

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /validation/i);
  });

  test('GET /api/tickets filters by status, priority, and ?q= search', async () => {
    await Ticket.create([
      {
        title: 'VPN login failure',
        description: 'Cannot authenticate on corporate VPN',
        category: 'Access',
        priority: 'High',
        status: 'Open',
      },
      {
        title: 'Add CSV export',
        description: 'Allow exporting monthly invoices',
        category: 'Feature',
        priority: 'Low',
        status: 'In Progress',
      },
    ]);

    const res = await request(app).get(
      '/api/tickets?status=Open&priority=High&q=VPN'
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].title, 'VPN login failure');
  });

  test('GET /api/tickets/:id returns 400 on invalid ObjectId and 404 when not found', async () => {
    const badIdRes = await request(app).get('/api/tickets/not-a-valid-id');
    assert.equal(badIdRes.statusCode, 400);
    assert.equal(badIdRes.body.message, 'Invalid ticket ID');

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app).get(`/api/tickets/${missingId}`);
    assert.equal(notFoundRes.statusCode, 404);
  });

  test('PATCH /api/tickets/:id requires resolutionNote when marking Resolved', async () => {
    const ticket = await Ticket.create({
      title: 'Database connection pool exhaustion',
      description: 'API pods exhaust pool under peak traffic',
      category: 'Infrastructure',
      priority: 'High',
    });

    const failRes = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .send({ status: 'Resolved' });

    assert.equal(failRes.statusCode, 400);

    const okRes = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .send({
        status: 'Resolved',
        resolutionNote: 'Increased pool max size and added connection timeout',
      });

    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.status, 'Resolved');
    assert.match(okRes.body.resolutionNote, /Increased pool max size/);
  });

  test('GET /api/tickets/stats and DELETE /api/tickets/:id work accurately', async () => {
    const overdueDate = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const ticket = await Ticket.create({
      title: 'Overdue SSL renewal alert',
      description: 'Staging ingress certificate expired',
      category: 'Infrastructure',
      priority: 'Critical',
      status: 'Open',
      slaDueAt: overdueDate,
    });

    const statsRes = await request(app).get('/api/tickets/stats');
    assert.equal(statsRes.statusCode, 200);
    assert.equal(statsRes.body.total, 1);
    assert.equal(statsRes.body.byStatus.Open, 1);
    assert.equal(statsRes.body.overdueOpen, 1);

    const delRes = await request(app).delete(`/api/tickets/${ticket._id}`);
    assert.equal(delRes.statusCode, 200);

    const afterStats = await request(app).get('/api/tickets/stats');
    assert.equal(afterStats.body.total, 0);
  });
});
