import { describe, it, expect, vi } from 'vitest';
const { loadAdmin, requireAdmin, requireAdminApi } = require('../../../middlewares/adminAuth');
const { createSessionToken } = require('../../../services/adminAuthService');
const adminConfig = require('../../../config/admin');
const { adminPassword } = require('../../fixtures/admin');

/** Membuat cookie sesi admin yang valid */
function issueCookie() {
  const name = adminConfig.cookieName;
  const token = createSessionToken();
  return { header: `${name}=${encodeURIComponent(token)}`, name, token };
}

describe('middlewares/adminAuth (F-11)', () => {
  describe('sesi cookie', () => {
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
