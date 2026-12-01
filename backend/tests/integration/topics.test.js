/**
 * Integration test CRUD /api/topics
 * Alur: HTTP request -> route -> middleware (requireAdminApi) -> controller -> validator -> model -> response JSON.
 * Hanya method Sequelize (findAll/findByPk/count/create) yang di-mock, sehingga database asli tidak tersentuh.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const Topic = require('../../models/topicModel');
const sequelize = require('../../config/database');
const { allTopics, topicOop, validTopicPayload, makeTopicInstance } = require('../fixtures/topics');
const { adminHeader, wrongPassword } = require('../fixtures/admin');

beforeEach(() => {
  vi.spyOn(Topic, 'findAll').mockResolvedValue(allTopics);
  vi.spyOn(Topic, 'count').mockResolvedValue(0); // nama belum dipakai
});

describe('Integration: REST API /api/topics', () => {
  describe('GET (publik)', () => {
    it('GET /api/topics mengembalikan seluruh topik', async () => {
      const res = await request(app).get('/api/topics');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ success: true, total: 3 });
      expect(res.body.data[1].nama).toBe(topicOop.nama);
    });

    it('GET /api/topics/:id mengembalikan detail topik', async () => {
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(topicOop);
      const res = await request(app).get('/api/topics/4');
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(4);
    });

    it.each(['99', 'abc'])('GET /api/topics/%s yang tidak ada -> 404', async (id) => {
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(null);
      const res = await request(app).get(`/api/topics/${id}`);
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/topics -> 500 jika database gagal', async () => {
      Topic.findAll.mockRejectedValue(new Error('ECONNREFUSED'));
      const res = await request(app).get('/api/topics');
      expect(res.status).toBe(500);
      expect(res.body.message).toBe('Gagal mengambil data dari database');
    });
  });

  describe('POST (khusus admin)', () => {
    it('menolak request tanpa X-Admin-Key (401)', async () => {
      const create = vi.spyOn(Topic, 'create');
      const res = await request(app).post('/api/topics').send(validTopicPayload);
      expect(res.status).toBe(401);
      expect(create).not.toHaveBeenCalled();
    });

    it('menolak X-Admin-Key yang salah (401)', async () => {
      const res = await request(app).post('/api/topics').set('X-Admin-Key', wrongPassword).send(validTopicPayload);
      expect(res.status).toBe(401);
    });

    it('menyimpan topik baru (201)', async () => {
      const create = vi.spyOn(Topic, 'create').mockImplementation(async (data) => ({ id: 10, ...data }));
      const res = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({ id: 10, nama: validTopicPayload.nama, levels: ['Pemula', 'Menengah'] });
      expect(create).toHaveBeenCalledTimes(1);
    });

    it('menolak data tidak valid (400)', async () => {
      const res = await request(app).post('/api/topics').set(adminHeader).send({ ...validTopicPayload, levels: ['Expert'] });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Tingkat pemahaman tidak dikenal');
    });

    it('menolak nama topik kembar (409)', async () => {
      Topic.count.mockResolvedValue(1);
      const res = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
      expect(res.status).toBe(409);
    });
  });

  describe('PUT (khusus admin)', () => {
    it('memperbarui sebagian data topik (200)', async () => {
      const instance = makeTopicInstance({ ...topicOop });
      const save = vi.spyOn(instance, 'save');
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(instance);

      const res = await request(app).put('/api/topics/4').set(adminHeader).send({ deskripsi: 'Deskripsi baru' });

      expect(res.status).toBe(200);
      expect(res.body.data.deskripsi).toBe('Deskripsi baru');
      expect(res.body.data.nama).toBe(topicOop.nama);
      expect(save).toHaveBeenCalled();
    });

    it('menolak tanpa X-Admin-Key (401)', async () => {
      const res = await request(app).put('/api/topics/4').send({ deskripsi: 'x' });
      expect(res.status).toBe(401);
    });

    it('mengembalikan 404 untuk topik yang tidak ada', async () => {
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(null);
      const res = await request(app).put('/api/topics/99').set(adminHeader).send({ deskripsi: 'x' });
      expect(res.status).toBe(404);
    });

    it('menolak nama yang sudah dipakai topik lain (409)', async () => {
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(makeTopicInstance({ ...topicOop }));
      Topic.count.mockResolvedValue(1);
      const res = await request(app).put('/api/topics/4').set(adminHeader).send({ nama: 'Pengenalan Git' });
      expect(res.status).toBe(409);
    });
  });

  describe('DELETE (khusus admin)', () => {
    it('menghapus topik (200)', async () => {
      const instance = makeTopicInstance({ ...topicOop });
      const destroy = vi.spyOn(instance, 'destroy');
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(instance);

      const res = await request(app).delete('/api/topics/4').set(adminHeader);

      expect(res.status).toBe(200);
      expect(destroy).toHaveBeenCalled();
    });

    it('menolak tanpa X-Admin-Key (401)', async () => {
      const res = await request(app).delete('/api/topics/4');
      expect(res.status).toBe(401);
    });

    it('mengembalikan 404 untuk topik yang tidak ada', async () => {
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(null);
      const res = await request(app).delete('/api/topics/99').set(adminHeader);
      expect(res.status).toBe(404);
    });
  });

  describe('lain-lain', () => {
    it('GET /api/status melaporkan status server & database', async () => {
      vi.spyOn(sequelize, 'authenticate').mockResolvedValue();
      const res = await request(app).get('/api/status');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: 'ok', database: { status: 'connected' } });
    });

    it('body JSON yang rusak dianggap input tidak valid (400)', async () => {
      const res = await request(app).post('/api/topics').set(adminHeader).set('Content-Type', 'application/json').send('{"nama":');
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Format JSON pada request body tidak valid');
    });

    it('endpoint API yang tidak ada -> 404 JSON', async () => {
      const res = await request(app).get('/api/tidak-ada');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ success: false, message: 'API endpoint not found' });
    });
  });
});
