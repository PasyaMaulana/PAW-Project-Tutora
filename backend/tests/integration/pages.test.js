/**
 * Integration test halaman web (EJS)
 * Alur: request -> route -> controller -> model (di-mock) -> render view dari folder frontend.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const Topic = require('../../models/topicModel');
const { allTopics, topicOop } = require('../fixtures/topics');

beforeEach(() => {
  vi.spyOn(Topic, 'findAll').mockResolvedValue(allTopics);
});

describe('Integration: halaman web', () => {
  it('beranda menampilkan katalog topik dari database (hanya lihat)', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Mau Belajar Apa Hari Ini?');
    expect(res.text).toContain(topicOop.nama);
    expect(res.text).not.toContain('/admin/topics/4/edit'); // tombol edit tidak tampil untuk publik
  });

  it('beranda tetap tampil dengan pesan ramah saat database gagal', async () => {
    Topic.findAll.mockRejectedValue(new Error('ECONNREFUSED'));
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Katalog sedang tidak dapat dimuat');
  });

  it('halaman AI Tutor memuat dropdown topik beserta level masing-masing', async () => {
    const res = await request(app).get('/assistant?topic=4&level=Menengah');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Tutora AI Tutor');
    expect(res.text).toContain('data-levels=');
    expect(res.text).toMatch(/value="Menengah"[^>]*checked/);
  });

  it('halaman Riwayat Belajar dapat dibuka', async () => {
    const res = await request(app).get('/riwayat');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Riwayat Chat');
  });

  it.each([
    ['/topics', '/#katalog'],
    ['/topics/create', '/admin/topics/create'],
    ['/topics/4/edit', '/admin/topics/4/edit'],
    ['/admin', '/admin/topics'],
  ])('URL lama/pintasan %s dialihkan ke %s', async (dari, ke) => {
    const res = await request(app).get(dari);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(ke);
  });

  it('asset frontend (CSS hasil build & JS) disajikan backend', async () => {
    const css = await request(app).get('/css/tailwind.css');
    const js = await request(app).get('/js/assistant.js');
    expect(css.status).toBe(200);
    expect(js.status).toBe(200);
  });

  it('halaman yang tidak ada -> 404', async () => {
    const res = await request(app).get('/halaman-tidak-ada');
    expect(res.status).toBe(404);
    expect(res.text).toContain('404');
  });
});
