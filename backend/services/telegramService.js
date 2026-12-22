const telegram = require('../config/telegram');
const format = require('../utils/telegramFormat');

/**
 * Pengiriman pesan Telegram ke admin (Week 14).
 * Semua fungsi di sini TIDAK PERNAH melempar error: kegagalan Telegram (token salah, tidak ada
 * internet, dan sebagainya) hanya dicatat di log server, agar proses bisnis tetap berjalan.
 */

/**
 * @returns {Promise<boolean>} true jika pesan terkirim
 */
async function sendToAdmin(text) {
  const { bot, adminChatId } = telegram;
  if (!bot || !adminChatId) return false; // Integrasi belum dikonfigurasi
  try {
    // Teks biasa tanpa parse_mode: nama topik berisi <b> atau * tampil apa adanya
    await bot.api.sendMessage({ chat_id: adminChatId, text, link_preview_options: { is_disabled: true } });
    return true;
  } catch (err) {
    console.error('Gagal mengirim notifikasi Telegram:', err.message);
    return false;
  }
}

const notifyTopicCreated = (topic, source) => sendToAdmin(format.topicCreated(topic, source));
const notifyTopicUpdated = (topic, before, changes, source) =>
  sendToAdmin(format.topicUpdated(topic, before, changes, source));
const notifyTopicDeleted = (topic, source) => sendToAdmin(format.topicDeleted(topic, source));

module.exports = { sendToAdmin, notifyTopicCreated, notifyTopicUpdated, notifyTopicDeleted };
