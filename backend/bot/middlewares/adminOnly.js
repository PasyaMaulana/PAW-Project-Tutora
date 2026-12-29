const telegram = require('../../config/telegram');

/** Apakah pesan berasal dari chat admin (TELEGRAM_CHAT_ID)? */
function isAdmin(ctx) {
  return Boolean(telegram.adminChatId) && String(ctx.chatId) === telegram.adminChatId;
}

/**
 * Middleware bot: command administratif hanya dijalankan untuk chat admin.
 * Selain itu data aplikasi tidak diambil sama sekali.
 */
async function adminOnly(ctx, next) {
  if (isAdmin(ctx)) return next();
  await ctx.reply('⛔ Perintah ini hanya untuk admin Tutora.');
}

module.exports = { adminOnly, isAdmin };
