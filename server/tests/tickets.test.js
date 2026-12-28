import { test, describe, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/services/prisma.js';
import { errorHandler } from '../src/middleware/errors.js';

const api = request(app);

const validTicket = (overrides = {}) => ({
  title: 'Printer offline',
  description: 'Second floor printer is unreachable from the office network.',
  priority: 'High',
  ...overrides,
});

const createViaApi = async (overrides = {}) => {
  const res = await api.post('/api/tickets').send(validTicket(overrides)).expect(201);
  return res.body.data;
};

const assertTicketShape = (ticket) => {
  assert.equal(typeof ticket.id, 'number');
  assert.equal(typeof ticket.title, 'string');
  assert.equal(typeof ticket.description, 'string');
  assert.ok(['Low', 'Medium', 'High'].includes(ticket.priority));
  assert.ok(['Open', 'In Progress', 'Resolved'].includes(ticket.status));
  assert.ok(!Number.isNaN(Date.parse(ticket.createdAt)));
  assert.ok(!Number.isNaN(Date.parse(ticket.updatedAt)));
};

beforeEach(async () => {
  await prisma.ticket.deleteMany();
});

after(async () => {
  await prisma.$disconnect();
});

describe('POST /api/tickets', () => {
  test('creates a ticket, trims whitespace, and forces status Open', async () => {
    const res = await api
      .post('/api/tickets')
      .send({
        title: '   Printer offline   ',
        description: '  Paper jam on tray 2  ',
        priority: 'Medium',
        status: 'Resolved',
      })
      .expect(201);

    assert.equal(res.body.success, true);
    const ticket = res.body.data;
    assertTicketShape(ticket);
    assert.equal(ticket.title, 'Printer offline');
    assert.equal(ticket.description, 'Paper jam on tray 2');
    assert.equal(ticket.priority, 'Medium');
    assert.equal(ticket.status, 'Open');
  });

  test('accepts all valid priorities and exact max field lengths', async () => {
    for (const priority of ['Low', 'Medium', 'High']) {
      const created = await createViaApi({
        title: 'a'.repeat(150),
        description: 'b'.repeat(5000),
        priority,
      });
      assert.equal(created.priority, priority);
      assert.equal(created.title.length, 150);
      assert.equal(created.description.length, 5000);
    }
  });

  test('creates multiple tickets independently with distinct IDs', async () => {
    const first = await createViaApi({ title: 'First issue', priority: 'Low' });
    const second = await createViaApi({ title: 'Second issue', priority: 'High' });

    assert.notEqual(first.id, second.id);
    assert.equal(first.title, 'First issue');
    assert.equal(second.title, 'Second issue');

    const list = await api.get('/api/tickets').expect(200);
    assert.equal(list.body.data.length, 2);
  });

  test('rejects missing, empty, whitespace-only, and over-limit fields', async () => {
    const cases = [
      [{ description: 'desc', priority: 'Low' }, 'title'],
      [{ title: '', description: 'desc', priority: 'Low' }, 'title'],
      [{ title: '   \t\n  ', description: 'desc', priority: 'Low' }, 'title'],
      [{ title: 'a'.repeat(151), description: 'desc', priority: 'Low' }, 'title'],
      [{ title: 'ok', priority: 'Low' }, 'description'],
      [{ title: 'ok', description: '', priority: 'Low' }, 'description'],
      [{ title: 'ok', description: '   \n  ', priority: 'Low' }, 'description'],
      [{ title: 'ok', description: 'b'.repeat(5001), priority: 'Low' }, 'description'],
      [{ title: 'ok', description: 'desc' }, 'priority'],
    ];

    for (const [body, field] of cases) {
      const res = await api.post('/api/tickets').send(body).expect(400);
      assert.equal(res.body.success, false);
      assert.equal(typeof res.body.message, 'string');
      assert.ok(res.body.errors?.[field], `expected validation error on ${field}`);
    }
  });

  test('rejects invalid priority values and wrong data types', async () => {
    const invalidBodies = [
      validTicket({ priority: 'Urgent' }),
      validTicket({ priority: 'high' }),
      validTicket({ priority: 1 }),
      validTicket({ priority: null }),
      validTicket({ priority: true }),
      validTicket({ priority: ['High'] }),
      validTicket({ title: 123 }),
      validTicket({ description: { text: 'oops' } }),
      {},
    ];

    for (const body of invalidBodies) {
      const res = await api.post('/api/tickets').send(body).expect(400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.errors);
    }
  });

  test('rejects unexpected fields and non-object JSON payloads', async () => {
    for (const extra of [{ id: 99 }, { createdAt: '2020-01-01T00:00:00.000Z' }, { updatedAt: '2020-01-01T00:00:00.000Z' }, { foo: 'bar' }]) {
      const res = await api.post('/api/tickets').send(validTicket(extra)).expect(400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /Unexpected field/i);
    }

    for (const raw of ['[]', '"hello"', '123', 'null']) {
      const res = await api
        .post('/api/tickets')
        .set('Content-Type', 'application/json')
        .send(raw)
        .expect(400);
      assert.equal(res.body.success, false);
    }
  });
});

describe('GET /api/tickets', () => {
  test('returns an empty list when the database has no tickets', async () => {
    const res = await api.get('/api/tickets').expect(200);
    assert.deepEqual(res.body, { success: true, data: [] });
  });

  test('filters by every supported status', async () => {
    const open = await createViaApi({ title: 'Open ticket' });
    const inProg = await createViaApi({ title: 'In progress ticket' });
    const resolved = await createViaApi({ title: 'Resolved ticket' });

    await api.patch(`/api/tickets/${inProg.id}`).send({ status: 'In Progress' }).expect(200);
    await api.patch(`/api/tickets/${resolved.id}`).send({ status: 'Resolved' }).expect(200);

    for (const [status, expectedId] of [
      ['Open', open.id],
      ['In Progress', inProg.id],
      ['Resolved', resolved.id],
    ]) {
      const res = await api.get(`/api/tickets?status=${encodeURIComponent(status)}`).expect(200);
      assert.equal(res.body.success, true);
      assert.deepEqual(res.body.data.map((t) => t.id), [expectedId]);
    }
  });

  test('searches titles by partial match, case, whitespace, and literal SQL wildcards', async () => {
    const vpn = await createViaApi({ title: 'VPN drops 100%' });
    const underscore = await createViaApi({ title: 'user_sync failed' });
    await createViaApi({ title: 'Keyboard broken' });

    const partial = await api.get('/api/tickets?q=vpn').expect(200);
    assert.deepEqual(partial.body.data.map((t) => t.id), [vpn.id]);

    const trimmedUpper = await api.get('/api/tickets?q=%20%20DROPS%20%20').expect(200);
    assert.deepEqual(trimmedUpper.body.data.map((t) => t.id), [vpn.id]);

    const literalPercent = await api.get('/api/tickets?q=%25').expect(200);
    assert.deepEqual(literalPercent.body.data.map((t) => t.id), [vpn.id]);

    const literalUnderscore = await api.get('/api/tickets?q=_').expect(200);
    assert.deepEqual(literalUnderscore.body.data.map((t) => t.id), [underscore.id]);

    const noMatch = await api.get('/api/tickets?q=nonexistent').expect(200);
    assert.deepEqual(noMatch.body.data, []);
  });

  test('sorts newest and oldest consistently and combines with status and search', async () => {
    const first = await createViaApi({ title: 'Network outage A' });
    const second = await createViaApi({ title: 'Network outage B' });
    const third = await createViaApi({ title: 'Network outage C' });

    await api.patch(`/api/tickets/${second.id}`).send({ status: 'In Progress' }).expect(200);

    const defaultNewest = await api.get('/api/tickets').expect(200);
    assert.deepEqual(defaultNewest.body.data.map((t) => t.id), [third.id, second.id, first.id]);

    const explicitNewest = await api.get('/api/tickets?sort=newest').expect(200);
    assert.deepEqual(explicitNewest.body.data.map((t) => t.id), [third.id, second.id, first.id]);

    const oldest = await api.get('/api/tickets?sort=oldest').expect(200);
    assert.deepEqual(oldest.body.data.map((t) => t.id), [first.id, second.id, third.id]);

    const combined = await api
      .get('/api/tickets?status=Open&q=network&sort=oldest')
      .expect(200);
    assert.deepEqual(combined.body.data.map((t) => t.id), [first.id, third.id]);
  });

  test('rejects invalid status, invalid sort, duplicate params, over-limit search, and unknown params', async () => {
    for (const query of [
      '?status=Closed',
      '?status=Open&status=Resolved',
      '?sort=priority',
      '?sort=asc',
      `?q=${'x'.repeat(151)}`,
      '?page=2',
    ]) {
      const res = await api.get(`/api/tickets${query}`).expect(400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.errors);
    }
  });
});

describe('GET /api/tickets/:id', () => {
  test('returns the full ticket record for an existing ID', async () => {
    const created = await createViaApi();
    const res = await api.get(`/api/tickets/${created.id}`).expect(200);

    assert.equal(res.body.success, true);
    assert.deepEqual(res.body.data, created);
  });

  test('returns 404 for a nonexistent numeric ID', async () => {
    const res = await api.get('/api/tickets/999999').expect(404);
    assert.deepEqual(res.body, { success: false, message: 'Ticket not found' });
  });

  test('rejects malformed, zero, leading-zero, negative, decimal, and oversized IDs', async () => {
    for (const badId of ['abc', '0', '01', '-1', '1.5', '1e2', '1234567890']) {
      const res = await api.get(`/api/tickets/${badId}`).expect(400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /positive whole number/i);
    }
  });
});

describe('PATCH /api/tickets/:id', () => {
  test('transitions status across valid values and preserves immutable fields', async () => {
    const created = await createViaApi();

    const inProgress = await api.patch(`/api/tickets/${created.id}`).send({ status: 'In Progress' }).expect(200);
    assert.equal(inProgress.body.success, true);
    assert.equal(inProgress.body.data.status, 'In Progress');
    assert.equal(inProgress.body.data.id, created.id);
    assert.equal(inProgress.body.data.createdAt, created.createdAt);
    assert.equal(inProgress.body.data.title, created.title);
    assert.equal(inProgress.body.data.description, created.description);
    assert.equal(inProgress.body.data.priority, created.priority);
    assert.ok(new Date(inProgress.body.data.updatedAt) >= new Date(created.updatedAt));

    const resolved = await api.patch(`/api/tickets/${created.id}`).send({ status: 'Resolved' }).expect(200);
    assert.equal(resolved.body.data.status, 'Resolved');
    assert.ok(new Date(resolved.body.data.updatedAt) >= new Date(inProgress.body.data.updatedAt));

    const reopened = await api.patch(`/api/tickets/${created.id}`).send({ status: 'Open' }).expect(200);
    assert.equal(reopened.body.data.status, 'Open');
    assert.equal(reopened.body.data.createdAt, created.createdAt);
  });

  test('rejects missing status, invalid status, wrong types, empty body, and unexpected/immutable fields', async () => {
    const created = await createViaApi();
    const invalidBodies = [
      {},
      { status: 'Closed' },
      { status: 'open' },
      { status: 1 },
      { status: null },
      { status: ['Open'] },
      { status: 'Open', id: 999 },
      { status: 'Open', createdAt: '2020-01-01T00:00:00.000Z' },
      { status: 'Open', title: 'Hijacked title' },
      { status: 'Open', description: 'Hijacked desc' },
      { status: 'Open', priority: 'Low' },
    ];

    for (const body of invalidBodies) {
      const res = await api.patch(`/api/tickets/${created.id}`).send(body).expect(400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.errors);
    }

    const empty = await api.patch(`/api/tickets/${created.id}`).expect(400);
    assert.equal(empty.body.success, false);

    // Ensure the ticket was not mutated by any rejected PATCH.
    const fetched = await api.get(`/api/tickets/${created.id}`).expect(200);
    assert.deepEqual(fetched.body.data, created);
  });

  test('returns 404 for nonexistent ticket and 400 for malformed IDs', async () => {
    const notFound = await api.patch('/api/tickets/999999').send({ status: 'Resolved' }).expect(404);
    assert.deepEqual(notFound.body, { success: false, message: 'Ticket not found' });

    for (const badId of ['abc', '0', '-5']) {
      const res = await api.patch(`/api/tickets/${badId}`).send({ status: 'Resolved' }).expect(400);
      assert.equal(res.body.success, false);
    }
  });
});

describe('DELETE /api/tickets/:id', () => {
  test('deletes a ticket and removes it from detail and list endpoints', async () => {
    const first = await createViaApi({ title: 'Keep me' });
    const target = await createViaApi({ title: 'Delete me' });

    const deleted = await api.delete(`/api/tickets/${target.id}`).expect(200);
    assert.deepEqual(deleted.body, { success: true, data: { id: target.id } });

    await api.get(`/api/tickets/${target.id}`).expect(404);
    await api.delete(`/api/tickets/${target.id}`).expect(404);

    const remaining = await api.get('/api/tickets').expect(200);
    assert.deepEqual(remaining.body.data.map((t) => t.id), [first.id]);
  });

  test('returns 404 for nonexistent ticket and 400 for invalid IDs', async () => {
    const notFound = await api.delete('/api/tickets/999999').expect(404);
    assert.deepEqual(notFound.body, { success: false, message: 'Ticket not found' });

    for (const badId of ['abc', '0', '-2', '1.2']) {
      const res = await api.delete(`/api/tickets/${badId}`).expect(400);
      assert.equal(res.body.success, false);
    }
  });
});

describe('Error handling, security, and database constraints', () => {
  test('handles malformed JSON, unsupported content types, oversized payloads, and unknown routes', async () => {
    const badJson = await api
      .post('/api/tickets')
      .set('Content-Type', 'application/json')
      .send('{bad')
      .expect(400);
    assert.deepEqual(badJson.body, { success: false, message: 'Request body is not valid JSON' });

    const plainText = await api
      .patch('/api/tickets/1')
      .set('Content-Type', 'text/plain')
      .send('Open')
      .expect(400);
    assert.equal(plainText.body.success, false);

    const tooLarge = await api
      .post('/api/tickets')
      .send(validTicket({ description: 'x'.repeat(40000) }))
      .expect(413);
    assert.deepEqual(tooLarge.body, { success: false, message: 'Request body is too large' });

    const missingGet = await api.get('/api/does-not-exist').expect(404);
    assert.deepEqual(missingGet.body, { success: false, message: 'Route not found' });

    const missingPost = await api.post('/api/does-not-exist').expect(404);
    assert.deepEqual(missingPost.body, { success: false, message: 'Route not found' });
  });

  test('does not expose stack traces, database details, or internal errors on 500s', () => {
    let statusCode;
    let payload;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        payload = body;
        return this;
      },
    };
    const err = new Error('SQLITE_ERROR: secret table details');
    err.errors = [{ secret: 'internal connection detail' }];
    const originalError = console.error;
    console.error = () => {};
    try {
      errorHandler(err, {}, res, () => {});
    } finally {
      console.error = originalError;
    }

    assert.equal(statusCode, 500);
    assert.deepEqual(payload, {
      success: false,
      message: 'Something went wrong on our side. Please try again.',
    });
    assert.equal('errors' in payload, false);
    assert.equal('stack' in payload, false);
  });

  test('database CHECK constraints reject invalid rows even when API validation is bypassed', async () => {
    const invalidRows = [
      { title: '   ', description: 'valid', priority: 'Low', status: 'Open' },
      { title: 'a'.repeat(151), description: 'valid', priority: 'Low', status: 'Open' },
      { title: 'valid', description: '   ', priority: 'Low', status: 'Open' },
      { title: 'valid', description: 'b'.repeat(5001), priority: 'Low', status: 'Open' },
      { title: 'valid', description: 'valid', priority: 'Urgent', status: 'Open' },
      { title: 'valid', description: 'valid', priority: 'Low', status: 'Closed' },
    ];

    for (const data of invalidRows) {
      await assert.rejects(prisma.ticket.create({ data }));
    }
  });
});
