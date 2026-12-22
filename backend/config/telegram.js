require('./index'); // Memastikan variabel .env sudah dimuat
const { Bot } = require('node-telegram-bot-api');

/**
 * Konfigurasi Telegram Bot (Week 14).
 * Bot hanya dipakai ADMIN: menerima notifikasi perubahan katalog & menjalankan command.
 *
 * File ini hanya MEMBUAT satu instance bot yang dipakai bersama oleh pengirim notifikasi dan
 * penerima command. Long polling baru dinyalakan di bot/bot.js saat server berjalan, sehingga
 * test otomatis dan `npm run seed` tidak ikut melakukan polling.
 */
const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const adminChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

// timeoutMs: batas waktu tiap request ke Telegram (long polling punya batas waktu sendiri)
const bot = token ? new Bot(token, { timeoutMs: 10000 }) : null;

module.exports = { bot, adminChatId };
