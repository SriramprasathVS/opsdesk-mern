const supertest = require('supertest');
const app = require('./app');

(async () => {
  let r;
  // Valid minimal create
  r = await supertest(app).post('/api/tickets').send({
    title: 'Test Ticket',
    description: 'Test Description',
    category: 'Bug'
  });
  console.log('POST valid minimal:', r.status, JSON.stringify(r.body));

  // Valid full create
  r = await supertest(app).post('/api/tickets').send({
    title: 'Full Ticket',
    description: 'Full Description',
    category: 'Feature',
    priority: 'High',
    status: 'In Progress',
    assignee: 'John',
    resolutionNote: 'Fixed it',
    slaDueAt: new Date().toISOString()
  });
  console.log('POST valid full:', r.status, JSON.stringify(r.body));

  // Valid update (partial)
  r = await supertest(app).patch('/api/tickets/507f1f77bcf86cd799439011').send({
    status: 'Resolved',
    resolutionNote: 'Done'
  });
  console.log('PATCH valid:', r.status, JSON.stringify(r.body));

  // Valid update with bad ObjectId
  r = await supertest(app).patch('/api/tickets/123abc').send({
    status: 'Resolved',
    resolutionNote: 'Done'
  });
  console.log('PATCH bad id:', r.status, JSON.stringify(r.body));

  // Update with invalid status enum
  r = await supertest(app).patch('/api/tickets/507f1f77bcf86cd799439011').send({
    status: 'InvalidStatus'
  });
  console.log('PATCH invalid status:', r.status, JSON.stringify(r.body));

  process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });