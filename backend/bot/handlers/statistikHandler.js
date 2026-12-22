const metrics = require('../../services/metricsService');
const topicService = require('../../services/topicService');
const { statistics } = require('../../utils/telegramFormat');

/**
 * /statistik: ringkasan pemakaian AI Tutor.
 * Memakai metricsService.getSummary() yang sama dengan GET /api/chat/metrics.
 */
module.exports = async function statistikHandler(ctx) {
  try {
    const { topics } = await topicService.list();
    await ctx.reply(statistics(metrics.getSummary(), topics.length));
  } catch (err) {
    console.error('Command /statistik gagal:', err.message);
    await ctx.reply('Statistik gagal diambil. Silakan coba lagi.');
  }
};
