const crypto = require('crypto');

/**
 * Memberi identitas unik pada setiap request lewat header X-Request-Id. ID yang sama ditulis
 * di log, sehingga satu respons bisa ditelusuri ke baris log dan error-nya.
 * ID selalu dibuat server; nilai dari klien diabaikan agar isi log tidak bisa disisipi.
 */
module.exports = function requestId(req, res, next) {
  req.id = `req-${crypto.randomUUID()}`;
  res.set('X-Request-Id', req.id);
  next();
};
