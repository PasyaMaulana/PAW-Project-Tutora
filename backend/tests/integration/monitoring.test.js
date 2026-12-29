/**
 * Integration test monitoring (Week 15): X-Request-Id, /health, /ready, /api/metrics, dan load test.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
const http = require('http');
const request = require('supertest');
const app = require('../../app');
const sequelize = require('../../config/database');
const Topic = require('../../models/topicModel');
const requestMetrics = require('../../services/requestMetricsService');
const { testEndpoint } = require('../../scripts/load-test');

beforeEach(() => requestMetrics.reset());

describe('Integration: monitoring', () => {
  it('setiap respons memiliki X-Request-Id unik dan nilai dari klien diabaikan', async () => {
    const a = await request(app).get('/health').set('X-Request-Id', 'palsu');
    const b = await request(app).get('/tidak-ada');
    expect(a.headers['x-request-id']).toMatch(/^req-[0-9a-f-]{36}$/);
    expect(b.headers['x-request-id']).toMatch(/^req-[0-9a-f-]{36}$/);
    expect(a.headers['x-request-id']).not.toBe(b.headers['x-request-id']);
  });

  it('GET /health -> 200 tanpa menyentuh database', async () => {
    const auth = vi.spyOn(sequelize, 'authenticate');
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(auth).not.toHaveBeenCalled();
  });

  it('GET /ready -> 200 jika database terhubung, 503 jika tidak', async () => {
    const auth = vi.spyOn(sequelize, 'authenticate').mockResolvedValue();
    expect((await request(app).get('/ready')).status).toBe(200);
    auth.mockRejectedValue(new Error('password rahasia salah'));
    const res = await request(app).get('/ready');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'not_ready', database: 'disconnected' });
  });

  it('GET /api/metrics menghitung status, termasuk body JSON rusak dan error 500', async () => {
    vi.spyOn(Topic, 'findAll').mockRejectedValue(new Error('down'));
    await request(app).get('/health');
    await request(app).post('/api/chat').set('Content-Type', 'application/json').send('{"rusak":');
    await request(app).get('/api/topics');

    const { body } = await request(app).get('/api/metrics');
    expect(body.data).toMatchObject({
      totalRequests: 3, httpStatus: { 200: 1, 400: 1, 500: 1 }, errors4xx: 1, errors5xx: 1,
    });
    expect(body.data.responseTimeMs.p99).toBeGreaterThanOrEqual(body.data.responseTimeMs.p50);
    expect(body.data.memoryMB.rss).toBeGreaterThan(0);
  });

  it('persentil hanya memakai sampel terbaru, total tetap menghitung semuanya', () => {
    for (let i = 0; i < requestMetrics.MAX_SAMPLES; i += 1) requestMetrics.record(200, 1000);
    for (let i = 0; i < requestMetrics.MAX_SAMPLES; i += 1) requestMetrics.record(200, 5);
    const summary = requestMetrics.getSummary();
    expect(summary.totalRequests).toBe(requestMetrics.MAX_SAMPLES * 2);
    expect(summary.responseTimeMs).toEqual({ samples: requestMetrics.MAX_SAMPLES, p50: 5, p95: 5, p99: 5 });
  });
});

describe('scripts/load-test', () => {
  it('mengirim tepat sejumlah request dan mengelompokkan status, timeout, dan koneksi gagal', async () => {
    let count = 0;
    const server = http.createServer((req, res) => {
      count += 1;
      if (req.url === '/lambat') return; // Tidak pernah dibalas
      res.statusCode = count % 2 ? 200 : 500;
      res.end('x');
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const options = { requests: 10, concurrency: 3, timeoutMs: 2000 };

    const mixed = await testEndpoint(`${base}/`, options);
    expect(count).toBe(10);
    expect(mixed).toMatchObject({ success: 5, failed: 5, results: { 200: 5, 500: 5 } });

    const slow = await testEndpoint(`${base}/lambat`, { requests: 2, concurrency: 2, timeoutMs: 50 });
    expect(slow).toMatchObject({ success: 0, failed: 2, p50: null, results: { timeout: 2 } });

    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    const down = await testEndpoint(`${base}/`, { requests: 2, concurrency: 1, timeoutMs: 2000 });
    expect(down).toMatchObject({ failed: 2, results: { 'gagal terhubung': 2 } });
  });
});
