const { isAdmin } = require('../middlewares/adminOnly');
const commands = require('../commands');

/**
 * /start: panduan untuk admin. Untuk chat lain hanya menampilkan chat ID miliknya sendiri,
 * yang diperlukan admin saat pertama kali mengisi TELEGRAM_CHAT_ID di .env.
 */
module.exports = async function startHandler(ctx) {
  if (!isAdmin(ctx)) {
    await ctx.reply(
      [
        '👋 Halo! Bot ini khusus untuk admin Tutora.',
        '',
        `Chat ID kamu: ${ctx.chatId}`,
        'Jika kamu admin, isi angka tersebut ke TELEGRAM_CHAT_ID di backend/.env, lalu restart server.',
      ].join('\n')
    );
    return;
  }

  await ctx.reply(
    [
      '👋 Halo Admin! Bot Tutora sudah aktif.',
      '',
      'Perintah yang tersedia:',
      ...commands.map((c) => `/${c.command} - ${c.description}`),
      '',
      'Notifikasi dikirim otomatis ke sini setiap topik ditambah, diubah, atau dihapus.',
    ].join('\n')
  );
};
