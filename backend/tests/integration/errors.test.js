/**
 * Integration test penanganan error global (app.js)
 * Alur: request -> route/body parser/controller melempar error -> global error handler -> response.
 */
import { describe, it, expect, vi } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const metrics = require('../../services/metricsService');
const { adminHeader } = require('../fixtures/admin');

describe('Integration: penanganan error global', () => {
  describe('kesalahan input pengguna (4xx)', () => {
    it('body JSON lebih dari 100 KB ke API dibalas 413, bukan 500', async () => {
      const besar = { nama: 'x', deskripsi: 'a'.repeat(150 * 1024) };
      const res = await request(app).post('/api/topics').set(adminHeader).send(besar);
      expect(res.status).toBe(413);
      expect(res.body).toEqual({ success: false, message: 'Ukuran request terlalu besar' });
    });

    it('form lebih dari 100 KB ke halaman web dibalas 413 dalam bentuk teks', async () => {
      const res = await request(app).post('/admin/login').type('form').send({ password: 'a'.repeat(150 * 1024) });
      expect(res.status).toBe(413);
      expect(res.text).toBe('413 - Ukuran request terlalu besar');
    });

    it('error 4xx lain yang tidak dikenal dibalas pesan umum', async () => {
      const res = await request(app).post('/api/chat').set('Content-Type', 'application/json; charset=utf-99').send('{"message":"hai"}');
      expect(res.status).toBe(415);
      expect(res.body).toEqual({ success: false, message: 'Request tidak valid' });
    });
  });

  describe('error tak terduga (500)', () => {
    it('API membalas 500 tanpa membocorkan detail error internal', async () => {
      vi.spyOn(metrics, 'getSummary').mockImplementation(() => {
        throw new Error('SequelizeConnectionError: password rahasia salah');
      });

      const res = await request(app).get('/api/chat/metrics');

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ success: false, message: 'Internal server error' });
      expect(JSON.stringify(res.body)).not.toContain('rahasia');
      expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/^\[req-.+\] Internal server error:$/), expect.any(Error)); // detail tetap tercatat di server
    });

    it('halaman web membalas 500 jika template gagal dirender', async () => {
      vi.spyOn(app, 'render').mockImplementation((view, options, callback) => callback(new Error('template rusak')));

      const res = await request(app).get('/riwayat');

      expect(res.status).toBe(500);
      expect(res.text).toBe('500 - Terjadi kesalahan internal pada server');
    });
  });
});
