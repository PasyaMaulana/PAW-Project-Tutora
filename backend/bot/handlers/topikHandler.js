const topicService = require('../../services/topicService');
const { topicList } = require('../../utils/telegramFormat');

/**
 * /topik atau /topik <kata>: daftar topik dari database.
 * Memakai topicService.list() yang sama dengan beranda web dan GET /api/topics.
 */
module.exports = async function topikHandler(ctx) {
  try {
    const { q, error, topics } = await topicService.list(ctx.match);
    const messages = error ? [`⚠️ ${error}`] : topicList(topics, q);
    for (const text of messages) await ctx.reply(text);
  } catch (err) {
    console.error('Command /topik gagal:', err.message);
    await ctx.reply('Data topik gagal diambil. Silakan coba lagi.');
  }
};
