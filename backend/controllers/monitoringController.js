const sequelize = require('../config/database');
const requestMetrics = require('../services/requestMetricsService');

/**
 * GET /health
 * Proses server masih hidup. Sengaja tidak menyentuh database.
 */
exports.health = (req, res) => {
  res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
};

/**
 * GET /ready
 * Aplikasi siap dipakai, termasuk database. 503 jika database belum dapat dihubungi.
 */
exports.ready = async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ status: 'ready', database: 'connected' });
  } catch (err) {
    console.error(`[${req.id}] Database belum siap:`, err.message);
    res.status(503).json({ status: 'not_ready', database: 'disconnected' });
  }
};

/**
 * GET /api/metrics
 * Ringkasan performa request HTTP sejak server menyala.
 */
exports.metrics = (req, res) => {
  res.json({ success: true, data: requestMetrics.getSummary() });
};
