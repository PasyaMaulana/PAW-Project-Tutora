const { isTransientError, isPollConflict } = require('node-telegram-bot-api');
const telegram = require('../config/telegram');
const commands = require('./commands');
const { adminOnly } = require('./middlewares/adminOnly');
const startHandler = require('./handlers/startHandler');
const topikHandler = require('./handlers/topikHandler');
const statistikHandler = require('./handlers/statistikHandler');

const RETRY_MS = 30000;

/** Menghubungkan setiap command dengan handler-nya. */
function registerHandlers(bot) {
  bot.command('start', startHandler);
  bot.command('topik', adminOnly, topikHandler);
  bot.command('statistik', adminOnly, statistikHandler);
  bot.catch((err) => console.error('Handler Telegram gagal:', err.message));
}

/**
 * Long polling: aplikasi terus bertanya ke Telegram "ada pesan baru?" (getUpdates). Telegram
 * menahan jawaban sampai ada pesan atau batas waktunya habis, lalu aplikasi bertanya lagi.
 * Berbeda dengan webhook, cara ini tidak membutuhkan alamat HTTPS publik.
 *
 * Kegagalan di sini tidak pernah mematikan server web.
 */
async function poll(bot) {
  try {
    await bot.startPolling(undefined, {
      onError: (err) => console.warn('⚠️  Polling Telegram terganggu, mencoba lagi:', err.message),
    });
  } catch (err) {
    if (isPollConflict(err)) {
      console.error('❌ Bot Telegram berhenti: token yang sama sedang dipakai proses lain. Matikan proses itu, lalu restart server.');
    } else if (isTransientError(err)) {
      console.warn(`⚠️  Telegram belum dapat dihubungi (${err.message}). Mencoba lagi dalam ${RETRY_MS / 1000} detik.`);
      setTimeout(() => poll(bot), RETRY_MS).unref();
    } else {
      console.error(`❌ Bot Telegram berhenti: ${err.message}. Periksa TELEGRAM_BOT_TOKEN di backend/.env.`);
    }
  }
}

/** Menyalakan bot. Dipanggil sekali dari app.js setelah server berhasil membuka port. */
function startBot() {
  const { bot, adminChatId } = telegram;
  if (!bot) {
    console.warn('⚠️  TELEGRAM_BOT_TOKEN belum diset di file .env, integrasi Telegram tidak aktif.');
    return;
  }
  if (!adminChatId) {
    console.warn('⚠️  TELEGRAM_CHAT_ID belum diset. Kirim /start ke bot untuk melihat chat ID, isi di file .env, lalu restart server.');
  }

  registerHandlers(bot);
  // Menu command di aplikasi Telegram hanya pelengkap, jadi kegagalannya cukup dicatat
  bot.api
    .setMyCommands({ commands })
    .then(() => console.log('🤖 Bot Telegram aktif (long polling)'))
    .catch((err) => console.warn('⚠️  Menu command Telegram gagal didaftarkan:', err.message));
  poll(bot);
}

module.exports = { startBot, registerHandlers, poll };
