/**
 * Integration test keamanan Week 12 pada halaman yang sudah ada:
 * - Pencarian topik di beranda & REST API: payload SQL Injection diperlakukan sebagai teks biasa
 * - Validasi server-side kata pencarian
 * - HTML escaping hasil pencarian
 * - Header keamanan (helmet/CSP) sebagai lapisan tambahan
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const { Op } = require('sequelize');
const app = require('../../app');
const Topic = require('../../models/topicModel');
const { allTopics, topicOop } = require('../fixtures/topics');

const SQLI = "' OR '1'='1";

beforeEach(() => {
  vi.spyOn(Topic, 'findAll').mockResolvedValue(allTopics);
});

/** Pola ILIKE yang benar-benar dikirim ke Sequelize pada pemanggilan findAll terakhir */
const polaTerakhir = () => Topic.findAll.mock.lastCall[0].where[Op.or][0].nama[Op.iLike];

describe('Integration: pencarian topik di beranda (GET /?q=)', () => {
  it('mencari topik dengan kata kunci', async () => {
    Topic.findAll.mockResolvedValue([topicOop]);
    const res = await request(app).get('/?q=oop');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Hasil pencarian untuk');
    expect(res.text).toContain(topicOop.nama);
    expect(polaTerakhir()).toBe('%oop%');
  });

  it('payload SQL Injection hanya dicari sebagai teks (parameterized query)', async () => {
    Topic.findAll.mockResolvedValue([]);
    const res = await request(app).get('/').query({ q: SQLI });
    expect(res.status).toBe(200);
    expect(polaTerakhir()).toBe(`%${SQLI}%`);
    expect(res.text).toContain('Tidak ada topik yang cocok');
  });

  it('kata kunci ditampilkan kembali dalam bentuk ter-escape', async () => {
    Topic.findAll.mockResolvedValue([]);
    const res = await request(app).get('/').query({ q: '<script>alert(1)</script>' });
    expect(res.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(res.text).not.toContain('<script>alert(1)</script>');
  });

  it('kata kunci lebih dari 100 karakter ditolak server tanpa query ke database', async () => {
    const res = await request(app).get('/').query({ q: 'a'.repeat(101) });
    expect(res.status).toBe(200);
    expect(res.text).toContain('Kata pencarian maksimal 100 karakter');
    expect(Topic.findAll).not.toHaveBeenCalled();
  });
});

describe('Integration: pencarian lewat REST API (GET /api/topics?q=)', () => {
  it('payload SQL Injection tidak membocorkan semua topik', async () => {
    Topic.findAll.mockResolvedValue([]);
    const res = await request(app).get('/api/topics').query({ q: SQLI });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(polaTerakhir()).toBe(`%${SQLI}%`);
  });

  it('menolak kata pencarian yang terlalu panjang (400)', async () => {
    const res = await request(app).get('/api/topics').query({ q: 'a'.repeat(101) });
    expect(res.status).toBe(400);
    expect(Topic.findAll).not.toHaveBeenCalled();
  });

  it('ID di luar batas INTEGER langsung 404 tanpa query ke database', async () => {
    const findByPk = vi.spyOn(Topic, 'findByPk');
    const res = await request(app).get('/api/topics/99999999999');
    expect(res.status).toBe(404);
    expect(findByPk).not.toHaveBeenCalled();
  });
});

describe('Integration: header keamanan (helmet)', () => {
  it('mengirim Content-Security-Policy yang melarang inline script', async () => {
    const res = await request(app).get('/');
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("script-src 'self' https://code.iconify.design");
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('menyembunyikan X-Powered-By dan menambah header pelindung lain', async () => {
    const res = await request(app).get('/api/status');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });
});
