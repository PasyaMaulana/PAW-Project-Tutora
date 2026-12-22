/**
 * Dijalankan sebelum setiap file test.
 * Variabel environment diisi SEBELUM kode aplikasi di-require, sehingga test tidak bergantung
 * pada backend/.env milik siapa pun (dotenv tidak menimpa variabel yang sudah ada).
 */
import { beforeEach, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ADMIN_PASSWORD = 'admin-test-123';
process.env.SESSION_SECRET = 'secret-khusus-pengujian';
process.env.GEMINI_API_KEY = 'fake-key-untuk-test'; // Gemini selalu di-mock, key ini tidak pernah dipakai
process.env.GEMINI_MODEL = 'model-utama-test';
process.env.GEMINI_FALLBACK_MODEL = 'model-cadangan-test';
process.env.GEMINI_TIMEOUT_MS = '2000';
process.env.CHAT_RATE_LIMIT_PER_MINUTE = '1000'; // Supaya test lain tidak terkena 429
process.env.ADMIN_LOGIN_LIMIT_PER_MINUTE = '10'; // Beberapa test perlu login berulang dalam satu file

process.env.TELEGRAM_BOT_TOKEN = '1:token-palsu-untuk-test'; // Telegram selalu di-mock
process.env.TELEGRAM_CHAT_ID = '1001';

// Pesan error/peringatan yang memang diharapkan (misalnya simulasi Gemini gagal)
// tidak perlu memenuhi output terminal saat test dijalankan.
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  // Tidak ada test yang boleh menghubungi Telegram sungguhan
  const { bot } = require('../../config/telegram');
  vi.spyOn(bot.api, 'sendMessage').mockResolvedValue({ message_id: 1 });
  vi.spyOn(bot.api, 'setMyCommands').mockResolvedValue(true);
  vi.spyOn(bot, 'startPolling').mockResolvedValue();
});
