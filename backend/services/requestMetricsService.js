const { percentile } = require('../utils/statistics');

/**
 * Metrik request HTTP sejak server menyala, disimpan di memori (hilang saat restart).
 * Berbeda dengan metricsService, yang khusus mengukur AI Tutor dan tersimpan di file.
 */
const MAX_SAMPLES = 1000; // Persentil dihitung dari request terbaru agar memori tidak terus bertambah

let durations = [];
let totalRequests = 0;
let byStatus = {};

/**
 * Mencatat satu request yang sudah selesai dibalas.
 * @param {number} status - Kode status HTTP.
 * @param {number} durationMs - Waktu pemrosesan di server dalam milidetik.
 * @returns {void}
 */
function record(status, durationMs) {
  durations[totalRequests % MAX_SAMPLES] = durationMs; // Menimpa sampel terlama setelah penuh
  totalRequests += 1;
  byStatus[status] = (byStatus[status] || 0) + 1;
}

const round = (value) => (value === null ? null : Math.round(value * 10) / 10);
const toMB = (bytes) => Math.round((bytes / 1024 / 1024) * 10) / 10;

function countStatus(min, max) {
  return Object.entries(byStatus).reduce((sum, [status, n]) => (status >= min && status <= max ? sum + n : sum), 0);
}

/**
 * Ringkasan metrik untuk GET /api/metrics.
 * @returns {{ uptimeSeconds: number, totalRequests: number, responseTimeMs: object,
 *             httpStatus: Object<string, number>, errors4xx: number, errors5xx: number, memoryMB: object }}
 */
function getSummary() {
  const { rss, heapUsed } = process.memoryUsage();
  return {
    uptimeSeconds: Math.round(process.uptime()),
    totalRequests,
    responseTimeMs: {
      samples: durations.length,
      p50: round(percentile(durations, 50)),
      p95: round(percentile(durations, 95)),
      p99: round(percentile(durations, 99)),
    },
    httpStatus: { ...byStatus },
    errors4xx: countStatus(400, 499),
    errors5xx: countStatus(500, 599),
    memoryMB: { rss: toMB(rss), heapUsed: toMB(heapUsed) },
  };
}

/** Mengosongkan metrik (dipakai test). */
function reset() {
  durations = [];
  totalRequests = 0;
  byStatus = {};
}

module.exports = { record, getSummary, reset, MAX_SAMPLES };
