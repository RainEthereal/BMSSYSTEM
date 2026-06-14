const express = require('express');
const { createDb } = require('../db');

// Use jest.doMock (not hoisted) + jest.resetModules so we can inject
// an in-memory db into the route modules before they are required.

let app;
let testDb;

beforeAll(() => {
  testDb = createDb(':memory:');

  jest.resetModules();
  jest.doMock('../db', () => testDb);

  app = express();
  app.use(express.json());
  app.use('/api/history', require('../routes/history'));
  app.use('/api/alerts', require('../routes/alerts'));
  app.use('/api/settings', require('../routes/settings'));

  jest.resetModules();
});

afterAll(() => {
  jest.resetModules();
});

// Lazy-require supertest after the mock is in place (the app is already built,
// so this is just for the request helper — it has no dependency on db).
const request = require('supertest');

test('GET /api/history mengembalikan array', async () => {
  const res = await request(app).get('/api/history?range=1h');
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
});

test('GET /api/history dengan range 6h', async () => {
  const res = await request(app).get('/api/history?range=6h');
  expect(res.status).toBe(200);
});

test('GET /api/alerts mengembalikan array', async () => {
  const res = await request(app).get('/api/alerts');
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
});

test('GET /api/settings mengembalikan default thresholds', async () => {
  const res = await request(app).get('/api/settings');
  expect(res.status).toBe(200);
  expect(res.body.low_voltage_threshold).toBe('11.5');
  expect(res.body.high_current_threshold).toBe('5.0');
  expect(res.body.battery_critical_threshold).toBe('20');
});

test('POST /api/settings mengubah threshold', async () => {
  const res = await request(app)
    .post('/api/settings')
    .send({ key: 'low_voltage_threshold', value: '12.0' });
  expect(res.status).toBe(200);
  expect(res.body.ok).toBe(true);
});

test('POST /api/settings menolak key yang tidak valid', async () => {
  const res = await request(app)
    .post('/api/settings')
    .send({ key: 'invalid_key', value: '99' });
  expect(res.status).toBe(400);
});
