import { describe, it, expect, vi, afterEach } from 'vitest';
const { NetworkError, TelegramApiError } = require('node-telegram-bot-api');
const telegram = require('../../../config/telegram');
const telegramNotifier = require('../../../utils/telegramNotifier');
const topicService = require('../../../services/topicService');
const Topic = require('../../../models/topicModel');
const { startBot, poll } = require('../../../bot/bot');
const { isAdmin } = require('../../../bot/middlewares/adminOnly');
const format = require('../../../utils/telegramFormat');
const { topicOop } = require('../../fixtures/topics');

const { bot, adminChatId } = telegram;
const flush = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => {
  telegram.bot = bot;
  telegram.adminChatId = adminChatId;
  vi.useRealTimers();
});

describe('utils/telegramNotifier', () => {
  it('mengembalikan true jika pesan terkirim, false jika gagal', async () => {
    expect(await telegramNotifier.sendToAdmin('halo')).toBe(true);
    bot.api.sendMessage.mockRejectedValue(new Error('x'));
    expect(await telegramNotifier.sendToAdmin('halo')).toBe(false);
  });

  it.each([['token', 'bot', null], ['chat ID', 'adminChatId', '']])('melewati pengiriman jika %s belum diset', async (_, key, value) => {
    telegram[key] = value;
    expect(await telegramNotifier.sendToAdmin('halo')).toBe(false);
    expect(bot.api.sendMessage).not.toHaveBeenCalled();
  });
});

describe('services/topicService', () => {
  it('update mengembalikan not_found jika topik terhapus di tengah proses', async () => {
    vi.spyOn(Topic, 'getById').mockResolvedValue(topicOop);
    vi.spyOn(Topic, 'updateTopic').mockResolvedValue(null);
    expect(await topicService.update(4, { kategori: 'Baru' }, 'uji', { partial: true })).toEqual({ status: 'not_found' });
    expect(bot.api.sendMessage).not.toHaveBeenCalled();
  });
});

describe('bot/middlewares/adminOnly', () => {
  it('tidak ada yang dianggap admin selama TELEGRAM_CHAT_ID kosong', () => {
    expect(isAdmin({ chatId: 1001 })).toBe(true);
    telegram.adminChatId = '';
    expect(isAdmin({ chatId: undefined })).toBe(false);
    expect(isAdmin({ chatId: '' })).toBe(false);
  });
});

describe('bot/bot', () => {
  it('menyalakan satu polling dan mendaftarkan menu command', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    startBot();
    await flush();
    expect(bot.startPolling).toHaveBeenCalledTimes(1);
    expect(bot.api.setMyCommands).toHaveBeenCalledTimes(1);
  });

  it('tidak polling jika token belum diset', () => {
    telegram.bot = null;
    startBot();
    expect(bot.startPolling).not.toHaveBeenCalled();
    expect(console.warn.mock.calls[0][0]).toContain('TELEGRAM_BOT_TOKEN');
  });

  it('memberi petunjuk chat ID dan tetap jalan meski menu gagal didaftarkan', async () => {
    telegram.adminChatId = '';
    bot.api.setMyCommands.mockRejectedValue(new Error('x'));
    startBot();
    await flush();
    expect(console.warn.mock.calls.flat().join(' ')).toMatch(/TELEGRAM_CHAT_ID.*Menu command/s);
    expect(bot.startPolling).toHaveBeenCalledTimes(1);
  });

  it('mencoba lagi setelah gangguan jaringan', async () => {
    vi.useFakeTimers();
    bot.startPolling.mockRejectedValueOnce(new NetworkError('offline'));
    await poll(bot);
    expect(bot.startPolling).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30000);
    expect(bot.startPolling).toHaveBeenCalledTimes(2);
  });

  it.each([
    [409, 'dipakai proses lain'],
    [401, 'Periksa TELEGRAM_BOT_TOKEN'],
  ])('berhenti dengan petunjuk saat Telegram membalas %i', async (code, pesan) => {
    vi.useFakeTimers();
    bot.startPolling.mockRejectedValue(new TelegramApiError(code, 'ditolak'));
    await poll(bot);
    await vi.advanceTimersByTimeAsync(60000);
    expect(bot.startPolling).toHaveBeenCalledTimes(1);
    expect(console.error.mock.calls[0][0]).toContain(pesan);
  });
});

describe('utils/telegramFormat', () => {
  it('memotong deskripsi panjang di notifikasi', () => {
    const text = format.topicCreated({ ...topicOop, deskripsi: 'a'.repeat(1000) }, 'uji');
    expect(text).toContain('…');
    expect(text.length).toBeLessThan(600);
  });

  it('memecah daftar topik panjang tanpa ada yang hilang', () => {
    const topics = Array.from({ length: 100 }, (_, i) => ({ ...topicOop, id: i + 1, nama: `Topik ${i + 1} ${'x'.repeat(100)}` }));
    const messages = format.topicList(topics, '');
    expect(messages.length).toBeGreaterThan(1);
    messages.forEach((m) => expect(m.length).toBeLessThanOrEqual(format.MAX_MESSAGE));
    expect(messages.join('\n').match(/^#\d+/gm)).toHaveLength(100);
  });

  it.each([['', 'Belum ada topik'], ['abc', 'cocok dengan "abc"']])('menangani daftar kosong (%s)', (q, pesan) => {
    expect(format.topicList([], q)[0]).toContain(pesan);
  });
});
