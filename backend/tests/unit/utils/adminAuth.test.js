import { describe, it, expect, vi } from 'vitest';
const {
  isValidPassword, startSession, endSession, loadAdmin, requireAdmin, requireAdminApi,
} = require('../../../middlewares/adminAuth');
const adminConfig = require('../../../config/admin');
const { adminPassword, wrongPassword } = require('../../fixtures/admin');

/** Membuat cookie sesi admin yang valid lewat startSession */
function issueCookie() {
  const res = { cookie: vi.fn() };
  startSession({ secure: false }, res);
  const [name, token, options] = res.cookie.mock.calls[0];
  return { header: `${name}=${encodeURIComponent(token)}`, name, token, options };
}

describe('middlewares/adminAuth (F-11)', () => {
  describe('isValidPassword', () => {
    it('menerima kata sandi admin yang benar', () => {
      expect(isValidPassword(adminPassword)).toBe(true);
    });

    it('menolak kata sandi salah, kosong, atau bukan string', () => {
      expect(isValidPassword(wrongPassword)).toBe(false);
      expect(isValidPassword('')).toBe(false);
      expect(isValidPassword(undefined)).toBe(false);
    });
  });

  describe('sesi cookie', () => {
    it('startSession memasang cookie HttpOnly & SameSite=Lax', () => {
      const { name, options } = issueCookie();
      expect(name).toBe(adminConfig.cookieName);
      expect(options).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
    });

    it('endSession menghapus cookie sesi', () => {
      const res = { clearCookie: vi.fn() };
      endSession({ secure: false }, res);
      expect(res.clearCookie).toHaveBeenCalledWith(adminConfig.cookieName, expect.objectContaining({ httpOnly: true }));
    });

    it('loadAdmin menandai pengunjung dengan cookie valid sebagai admin', () => {
      const { header } = issueCookie();
      const res = { locals: {} };
      const next = vi.fn();
      loadAdmin({ headers: { cookie: `tema=gelap; ${header}` } }, res, next);
      expect(res.locals.isAdmin).toBe(true);
      expect(next).toHaveBeenCalled();
    });

    it('menolak cookie yang tanda tangannya dipalsukan', () => {
      const { name, token } = issueCookie();
      const palsu = token.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a'));
      const res = { locals: {} };
      loadAdmin({ headers: { cookie: `${name}=${palsu}` } }, res, vi.fn());
      expect(res.locals.isAdmin).toBe(false);
    });

    it('menolak cookie yang sudah kedaluwarsa', () => {
      const { header } = issueCookie();
      vi.spyOn(Date, 'now').mockReturnValue(Date.now() + adminConfig.sessionMaxAgeMs + 1000);
      const res = { locals: {} };
      loadAdmin({ headers: { cookie: header } }, res, vi.fn());
      expect(res.locals.isAdmin).toBe(false);
    });

    it('menganggap pengunjung tanpa cookie bukan admin', () => {
      const res = { locals: {} };
      loadAdmin({ headers: {} }, res, vi.fn());
      expect(res.locals.isAdmin).toBe(false);
    });
  });

  describe('requireAdmin (halaman web)', () => {
    it('mengarahkan ke halaman login dengan parameter next', () => {
      const res = { redirect: vi.fn() };
      requireAdmin({ headers: {}, method: 'GET', originalUrl: '/admin/topics/create' }, res, vi.fn());
      expect(res.redirect).toHaveBeenCalledWith('/admin/login?next=%2Fadmin%2Ftopics%2Fcreate');
    });

    it('mengarahkan request POST tanpa sesi ke halaman login daftar topik', () => {
      const res = { redirect: vi.fn() };
      requireAdmin({ headers: {}, method: 'POST', originalUrl: '/admin/topics/1/delete' }, res, vi.fn());
      expect(res.redirect).toHaveBeenCalledWith('/admin/login?next=%2Fadmin%2Ftopics');
    });

    it('meneruskan admin yang sudah login', () => {
      const { header } = issueCookie();
      const next = vi.fn();
      requireAdmin({ headers: { cookie: header }, method: 'GET', originalUrl: '/admin/topics' }, {}, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('requireAdminApi (REST API)', () => {
    const makeRes = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });

    it('menolak request tanpa X-Admin-Key dengan 401', () => {
      const res = makeRes();
      requireAdminApi({ headers: {}, get: () => undefined }, res, vi.fn());
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('menerima header X-Admin-Key yang benar', () => {
      const next = vi.fn();
      requireAdminApi({ headers: {}, get: () => adminPassword }, makeRes(), next);
      expect(next).toHaveBeenCalled();
    });

    it('menerima sesi cookie admin tanpa header', () => {
      const { header } = issueCookie();
      const next = vi.fn();
      requireAdminApi({ headers: { cookie: header }, get: () => undefined }, makeRes(), next);
      expect(next).toHaveBeenCalled();
    });
  });
});
