import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/services/prisma.js';

const api = request(app);
const valid = { title: '  Printer offline  ', description: 'Second floor printer', priority: 'High' };
after(() => prisma.$disconnect());

test('create trims input and forces status Open', async () => {
  const res = await api.post('/api/tickets').send({ ...valid, status: 'Resolved' }).expect(201);
  assert.equal(res.body.data.title, 'Printer offline');
  assert.equal(res.body.data.status, 'Open');
});

test('rejects invalid input', async () => {
  for (const body of [
    { ...valid, title: '   ' },
    { ...valid, description: '' },
    { ...valid, priority: 'Urgent' },
    { ...valid, title: 'x'.repeat(151) },
    { ...valid, id: 99 },
    {},
  ]) await api.post('/api/tickets').send(body).expect(400);
  await api.post('/api/tickets').expect(400);
  await api.post('/api/tickets').set('Content-Type', 'application/json').send('{bad').expect(400);
  await api.post('/api/tickets').send({ ...valid, description: 'x'.repeat(40000) }).expect(413);
});

test('read, filter, search, sort and update', async () => {
  const { body } = await api.post('/api/tickets').send({ ...valid, title: 'VPN drops 100%' }).expect(201);
  const { id } = body.data;
  await api.get(`/api/tickets/${id}`).expect(200);

  const patched = await api.patch(`/api/tickets/${id}`).send({ status: 'In Progress' }).expect(200);
  assert.ok(new Date(patched.body.data.updatedAt) >= new Date(body.data.updatedAt));

  const filtered = await api.get('/api/tickets?status=In%20Progress').expect(200);
  assert.deepEqual(filtered.body.data.map((t) => t.id), [id]);
  assert.equal((await api.get('/api/tickets?q=vpn')).body.data.length, 1);
  assert.equal((await api.get('/api/tickets?q=%25')).body.data.length, 1);
  assert.equal((await api.get('/api/tickets')).body.data[0].id, id);
  assert.notEqual((await api.get('/api/tickets?sort=oldest')).body.data[0].id, id);
});

test('rejects bad updates, ids and queries', async () => {
  for (const body of [{}, { status: 'Closed' }, { status: 'Open', title: 'x' }]) {
    await api.patch('/api/tickets/1').send(body).expect(400);
  }
  await api.get('/api/tickets/abc').expect(400);
  await api.get('/api/tickets?status=Nope').expect(400);
  await api.get('/api/tickets/999999').expect(404);
  await api.patch('/api/tickets/999999').send({ status: 'Open' }).expect(404);
});

test('delete removes a ticket', async () => {
  await api.delete('/api/tickets/1').expect(200);
  await api.get('/api/tickets/1').expect(404);
  await api.delete('/api/tickets/1').expect(404);
});

test('database constraints reject bad rows even without the API', async () => {
  await assert.rejects(prisma.ticket.create({ data: { title: 'a', description: 'b', priority: 'Urgent' } }));
});
