const adminConfig = require('../config/admin');
const { isValidPassword, isValidSessionToken } = require('../services/adminAuthService');

/**
 * Penjaga akses admin (F-11, US-10). Pemeriksaan kata sandi & token ada di services/adminAuthService.js.
 * - Halaman web: cookie sesi bertanda tangan HMAC
 * - REST API  : header "X-Admin-Key: <ADMIN_PASSWORD>" (untuk pengujian Postman) atau cookie sesi
 */

/** Membaca cookie dari header tanpa library tambahan. */
function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try { return decodeURIComponent(part.slice(idx + 1).trim()); } catch (_) { return null; }
    }
  }
  return null;
}

function hasAdminSession(req) {
  return isValidSessionToken(readCookie(req, adminConfig.cookieName));
}

/** Middleware global: menandai apakah pengunjung adalah admin (dipakai navbar & view). */
function loadAdmin(req, res, next) {
  res.locals.isAdmin = hasAdminSession(req);
  next();
}

/** Proteksi halaman web admin: belum login -> diarahkan ke halaman login. */
function requireAdmin(req, res, next) {
  if (hasAdminSession(req)) return next();
  const nextUrl = req.method === 'GET' ? req.originalUrl : '/admin/topics';
  return res.redirect('/admin/login?next=' + encodeURIComponent(nextUrl));
}

/** Proteksi REST API: wajib header X-Admin-Key yang benar atau sesi admin aktif. */
function requireAdminApi(req, res, next) {
  if (hasAdminSession(req) || isValidPassword(req.get('X-Admin-Key'))) return next();
  return res.status(401).json({
    success: false,
    message: 'Akses ditolak. Endpoint ini khusus admin, sertakan header X-Admin-Key yang valid.',
  });
}

module.exports = { loadAdmin, requireAdmin, requireAdminApi };
