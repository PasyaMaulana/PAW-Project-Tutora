import { describe, it, expect, vi } from 'vitest';
const Topic = require('../../../models/topicModel');
const adminConfig = require('../../../config/admin');
const adminController = require('../../../controllers/adminController');
const { allTopics } = require('../../fixtures/topics');
const { adminPassword, wrongPassword } = require('../../fixtures/admin');

function makeRes(isAdmin = false) {
  return {
    locals: { isAdmin },
    status: vi.fn().mockReturnThis(),
    render: vi.fn(),
    redirect: vi.fn(),
    cookie: vi.fn(),
    clearCookie: vi.fn(),
  };
}

describe('controllers/adminController', () => {
  describe('loginPage', () => {
    it('merender halaman login untuk pengunjung biasa', () => {
      const res = makeRes();
      adminController.loginPage({ query: { next: '/admin/topics/create' } }, res);
      expect(res.render).toHaveBeenCalledWith('admin/login', expect.objectContaining({ next: '/admin/topics/create', error: null }));
    });

    it('langsung mengarahkan admin yang sudah login', () => {
      const res = makeRes(true);
      adminController.loginPage({ query: {} }, res);
      expect(res.redirect).toHaveBeenCalledWith('/admin/topics');
    });

    it.each(['https://situs-jahat.com', '//situs-jahat.com', '/riwayat'])('mencegah open redirect ke %s', (next) => {
      const res = makeRes(true);
      adminController.loginPage({ query: { next } }, res);
      expect(res.redirect).toHaveBeenCalledWith('/admin/topics');
    });
  });

  describe('login', () => {
    it('menolak kata sandi salah dengan 401', () => {
      const res = makeRes();
      adminController.login({ body: { password: wrongPassword }, secure: false }, res);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.render.mock.calls[0][1].error).toBe('Kata sandi admin salah.');
      expect(res.cookie).not.toHaveBeenCalled();
    });

    it('memasang cookie sesi lalu redirect saat kata sandi benar', () => {
      const res = makeRes();
      adminController.login({ body: { password: adminPassword, next: '/admin/topics/create' }, secure: false }, res);
      expect(res.cookie).toHaveBeenCalledWith(adminConfig.cookieName, expect.any(String), expect.objectContaining({
        httpOnly: true, sameSite: 'lax', path: '/', maxAge: adminConfig.sessionMaxAgeMs,
      }));
      expect(res.redirect).toHaveBeenCalledWith('/admin/topics/create');
    });

    it('mengembalikan 503 jika ADMIN_PASSWORD belum dikonfigurasi', () => {
      adminConfig.isConfigured = false;
      try {
        const res = makeRes();
        adminController.login({ body: { password: 'apa saja' } }, res);
        expect(res.status).toHaveBeenCalledWith(503);
      } finally {
        adminConfig.isConfigured = true;
      }
    });
  });

  it('loginLimited menampilkan pesan batas percobaan login (429)', () => {
    const res = makeRes();
    adminController.loginLimited({ body: {} }, res, 42);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.render.mock.calls[0][1].error).toContain('42 detik');
  });

  it('logout menghapus cookie lalu kembali ke beranda', () => {
    const res = makeRes(true);
    adminController.logout({ secure: false }, res);
    expect(res.clearCookie).toHaveBeenCalledWith(adminConfig.cookieName, expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }));
    expect(res.redirect.mock.calls[0][0]).toMatch(/^\/\?success=/);
  });

  describe('topicsPage (Kelola Topik)', () => {
    it('merender daftar topik', async () => {
      vi.spyOn(Topic, 'getAll').mockResolvedValue(allTopics);
      const res = makeRes(true);
      await adminController.topicsPage({ query: { success: 'Tersimpan' } }, res);
      expect(res.render).toHaveBeenCalledWith('admin/topics', expect.objectContaining({ topics: allTopics, success: 'Tersimpan', dbError: null }));
    });

    it('menampilkan pesan jika database gagal', async () => {
      vi.spyOn(Topic, 'getAll').mockRejectedValue(new Error('down'));
      const res = makeRes(true);
      await adminController.topicsPage({ query: {} }, res);
      expect(res.render.mock.calls[0][1].dbError).toContain('Katalog gagal dimuat');
    });
  });
});
