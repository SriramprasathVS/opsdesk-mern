const supertest = require('supertest');
const app = require('./app');

(async () => {
  let r;
  r = await supertest(app).post('/api/tickets').send({});
  console.log('POST empty:', r.status, JSON.stringify(r.body));

  r = await supertest(app).post('/api/tickets').send({
    title: 'Test', description: 'Desc', category: 'Nope', priority: 'Low',
    status: 'Open', assignee: 'a', resolutionNote: ''
  });
  console.log('POST bad category:', r.status, JSON.stringify(r.body));

  r = await supertest(app).get('/api/nonexistent');
  console.log('unknown route:', r.status, JSON.stringify(r.body));

  r = await supertest(app).get('/api/tickets/123abc');
  console.log('bad id get:', r.status, JSON.stringify(r.body));

  r = await supertest(app).patch('/api/tickets/123abc').send({});
  console.log('bad id patch:', r.status, JSON.stringify(r.body));

  r = await supertest(app).patch('/api/tickets/123abc').send({ status: 'Resolved' });
  console.log('patch bad id with status:', r.status, JSON.stringify(r.body));

  process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
