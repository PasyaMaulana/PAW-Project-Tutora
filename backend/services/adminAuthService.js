const crypto = require('crypto');
const adminConfig = require('../config/admin');

/**
 * Logika autentikasi admin tanpa akun (F-11, US-10): kata sandi & token sesi.
 * File ini tidak mengenal req/res. Cookie dipasang di controllers/adminController.js,
 * sedangkan penjagaan rute ada di middlewares/adminAuth.js.
 */

const sha256 = (text) => crypto.createHash('sha256').update(String(text)).digest();
const sign = (value) => crypto.createHmac('sha256', adminConfig.sessionSecret).update(value).digest('hex');

/**
 * Memeriksa kata sandi admin dengan perbandingan yang aman dari timing attack.
 * @param {unknown} input - Kata sandi dari form login atau header X-Admin-Key.
 * @returns {boolean} true jika cocok dengan ADMIN_PASSWORD.
 */
function isValidPassword(input) {
  if (!adminConfig.isConfigured || typeof input !== 'string' || !input) return false;
  return crypto.timingSafeEqual(sha256(input), sha256(adminConfig.password));
}

/**
 * Membuat token sesi admin yang ditandatangani HMAC sehingga tidak dapat dipalsukan.
 * @returns {string} Token berformat "<waktu kedaluwarsa>.<tanda tangan>".
 */
function createSessionToken() {
  const expires = String(Date.now() + adminConfig.sessionMaxAgeMs);
  return `${expires}.${sign(expires)}`;
}

/**
 * Memeriksa tanda tangan dan masa berlaku token sesi.
 * @param {unknown} token - Nilai cookie sesi admin.
 * @returns {boolean} true jika token asli dan belum kedaluwarsa.
 */
function isValidSessionToken(token) {
  if (!adminConfig.isConfigured || typeof token !== 'string') return false;
  const [expires, signature] = token.split('.');
  if (!expires || !signature || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  const expected = Buffer.from(sign(expires), 'hex');
  const actual = Buffer.from(signature, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

module.exports = { isValidPassword, createSessionToken, isValidSessionToken };
