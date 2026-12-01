/**
 * Integration test area Admin (F-11 / US-10)
 * Alur login: request -> rate limiter -> controller -> verifikasi kata sandi -> cookie sesi -> halaman admin.
 * Alur kelola topik: cookie sesi -> requireAdmin -> controller -> validator -> model -> redirect/render EJS.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const Topic = require('../../models/topicModel');
const { allTopics, topicOop, validTopicPayload, makeTopicInstance } = require('../fixtures/topics');
const { adminPassword, wrongPassword } = require('../fixtures/admin');

beforeEach(() => {
  vi.spyOn(Topic, 'findAll').mockResolvedValue(allTopics);
  vi.spyOn(Topic, 'count').mockResolvedValue(0);
});

/** Login lewat form lalu kembalikan agent yang membawa cookie sesi admin */
async function loginAsAdmin() {
  const agent = request.agent(app);
  const res = await agent.post('/admin/login').type('form').send({ password: adminPassword, next: '/admin/topics' });
  expect(res.status).toBe(302);
  return agent;
}

describe('Integration: area Admin', () => {
  describe('login admin', () => {
    it('halaman admin tanpa login diarahkan ke halaman login', async () => {
      const res = await request(app).get('/admin/topics');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/login?next=%2Fadmin%2Ftopics');
    });

    it('menampilkan halaman login', async () => {
      const res = await request(app).get('/admin/login');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Masuk Admin');
    });

    it('menolak kata sandi salah (401) tanpa memberi cookie sesi', async () => {
      const res = await request(app).post('/admin/login').type('form').send({ password: wrongPassword });
      expect(res.status).toBe(401);
      expect(res.text).toContain('Kata sandi admin salah.');
      expect(res.headers['set-cookie']).toBeUndefined();
    });

    it('login benar memberi cookie HttpOnly dan membuka halaman Kelola Topik', async () => {
      const agent = request.agent(app);
      const login = await agent.post('/admin/login').type('form').send({ password: adminPassword, next: '/admin/topics' });

      expect(login.status).toBe(302);
      expect(login.headers.location).toBe('/admin/topics');
      expect(login.headers['set-cookie'][0]).toMatch(/tutora_admin=.+HttpOnly/i);

      const page = await agent.get('/admin/topics');
      expect(page.status).toBe(200);
      expect(page.text).toContain('Kelola Katalog Topik');
      expect(page.text).toContain(topicOop.nama);
    });
  });

  describe('kelola topik lewat form (admin login)', () => {
    it('menambah topik baru lalu kembali ke daftar dengan pesan sukses', async () => {
      const agent = await loginAsAdmin();
      const create = vi.spyOn(Topic, 'create').mockResolvedValue({ id: 10 });

      const res = await agent.post('/admin/topics').type('form').send(validTopicPayload);

      expect(res.status).toBe(302);
      expect(decodeURIComponent(res.headers.location)).toContain('berhasil ditambahkan ke katalog');
      expect(create).toHaveBeenCalledWith(expect.objectContaining({ nama: validTopicPayload.nama }));
    });

    it('menampilkan pesan error jika form tidak valid', async () => {
      const agent = await loginAsAdmin();
      const res = await agent.post('/admin/topics').type('form').send({ nama: '', deskripsi: '' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('Nama topik wajib diisi');
    });

    it('membuka form edit, menyimpan perubahan, lalu menghapus topik', async () => {
      const agent = await loginAsAdmin();
      const instance = makeTopicInstance({ ...topicOop });
      const destroy = vi.spyOn(instance, 'destroy');
      vi.spyOn(Topic, 'findByPk').mockResolvedValue(instance);

      const form = await agent.get('/admin/topics/4/edit');
      expect(form.status).toBe(200);
      expect(form.text).toContain(topicOop.nama);

      const update = await agent.post('/admin/topics/4/update').type('form').send({ ...validTopicPayload, nama: 'OOP Lanjutan' });
      expect(update.status).toBe(302);
      expect(decodeURIComponent(update.headers.location)).toContain('berhasil diperbarui');
      expect(instance.nama).toBe('OOP Lanjutan');

      const del = await agent.post('/admin/topics/4/delete');
      expect(del.status).toBe(302);
      expect(destroy).toHaveBeenCalled();
    });

    it('request ubah/hapus tanpa login ditolak dan data tidak berubah', async () => {
      const findByPk = vi.spyOn(Topic, 'findByPk');
      const res = await request(app).post('/admin/topics/4/delete');
      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('/admin/login');
      expect(findByPk).not.toHaveBeenCalled();
    });

    it('logout menghapus sesi sehingga halaman admin kembali tertutup', async () => {
      const agent = await loginAsAdmin();
      const logout = await agent.post('/admin/logout');
      expect(logout.status).toBe(302);

      const page = await agent.get('/admin/topics');
      expect(page.status).toBe(302);
      expect(page.headers.location).toContain('/admin/login');
    });
  });

  // Diletakkan paling akhir karena batas percobaan login dihitung per IP
  describe('pembatasan percobaan login', () => {
    it('percobaan login berlebihan ditolak dengan 429', async () => {
      const batas = Number(process.env.ADMIN_LOGIN_LIMIT_PER_MINUTE);
      let last;
      for (let i = 0; i <= batas && (!last || last.status !== 429); i++) {
        last = await request(app).post('/admin/login').type('form').send({ password: wrongPassword });
      }
      expect(last.status).toBe(429);
      expect(last.headers['retry-after']).toBeDefined();
      expect(last.text).toContain('Terlalu banyak percobaan login');
    });
  });
});
