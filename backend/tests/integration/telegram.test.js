/**
 * Integration test Telegram (Week 14)
 * - Notifikasi: HTTP request -> controller -> topicService -> telegramNotifier -> bot.api (di-mock)
 * - Command: update Telegram tiruan -> bot -> handler -> service -> balasan (di-mock)
 */
import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const Topic = require('../../models/topicModel');
const telegram = require('../../config/telegram');
const { registerHandlers } = require('../../bot/bot');
const { allTopics, topicOop, validTopicPayload, makeTopicInstance } = require('../fixtures/topics');
const { adminHeader, adminPassword } = require('../fixtures/admin');
const { ADMIN_CHAT_ID, STRANGER_CHAT_ID, messageUpdate } = require('../fixtures/telegram');

const { bot } = telegram;
const sent = () => bot.api.sendMessage.mock.calls.map(([params]) => params);

beforeAll(() => registerHandlers(bot));

beforeEach(() => {
  vi.spyOn(bot.api, 'getMe').mockResolvedValue({ id: 1, is_bot: true, username: 'TutoraTestBot' });
  vi.spyOn(Topic, 'findAll').mockResolvedValue(allTopics);
  vi.spyOn(Topic, 'count').mockResolvedValue(0);
  vi.spyOn(Topic, 'create').mockImplementation(async (data) => ({ id: 10, ...data }));
});

describe('Integration: notifikasi Telegram dari proses bisnis', () => {
  it('POST /api/topics yang berhasil mengirim satu notifikasi ke admin', async () => {
    const res = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
    expect(res.status).toBe(201);
    expect(sent()).toHaveLength(1);
    expect(sent()[0].chat_id).toBe(String(ADMIN_CHAT_ID));
    expect(sent()[0].text).toContain('TOPIK BARU');
    expect(sent()[0].text).toContain(`Nama: ${validTopicPayload.nama}`);
    expect(sent()[0].text).toContain('Sumber: REST API');
  });

  it('form Admin memakai service yang sama dan juga mengirim notifikasi', async () => {
    const agent = request.agent(app);
    await agent.post('/admin/login').type('form').send({ password: adminPassword });
    const res = await agent.post('/admin/topics').type('form').send(validTopicPayload);
    expect(res.headers.location).toContain('success=');
    expect(sent()).toHaveLength(1);
    expect(sent()[0].text).toContain('Sumber: Halaman Admin');
  });

  it('PUT memuat nilai lama dan baru, DELETE memuat topik yang dihapus', async () => {
    vi.spyOn(Topic, 'findByPk').mockImplementation(async () => makeTopicInstance(topicOop));
    await request(app).put('/api/topics/4').set(adminHeader).send({ kategori: 'Pemrograman' });
    await request(app).delete('/api/topics/4').set(adminHeader);
    expect(sent()).toHaveLength(2);
    expect(sent()[0].text).toContain('Kategori: Software Engineering → Pemrograman');
    expect(sent()[1].text).toContain('TOPIK DIHAPUS');
  });

  it('tidak mengirim notifikasi jika tidak ada nilai yang berubah', async () => {
    vi.spyOn(Topic, 'findByPk').mockImplementation(async () => makeTopicInstance(topicOop));
    const res = await request(app).put('/api/topics/4').set(adminHeader).send({ kategori: topicOop.kategori });
    expect(res.status).toBe(200);
    expect(sent()).toHaveLength(0);
  });

  it('tidak mengirim notifikasi jika proses bisnis gagal', async () => {
    const invalid = await request(app).post('/api/topics').set(adminHeader).send({ nama: '' });
    Topic.count.mockResolvedValue(1);
    const duplicate = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
    Topic.count.mockResolvedValue(0);
    Topic.create.mockRejectedValue(new Error('database mati'));
    const dbError = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
    expect([invalid.status, duplicate.status, dbError.status]).toEqual([400, 409, 500]);
    expect(sent()).toHaveLength(0);
  });

  it('topik tetap tersimpan walaupun Telegram gagal', async () => {
    bot.api.sendMessage.mockRejectedValue(new Error('401: Unauthorized'));
    const res = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
    expect(res.status).toBe(201);
    expect(Topic.create).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Gagal mengirim notifikasi Telegram:', '401: Unauthorized');
  });

  it('respons web tidak menunggu Telegram yang lambat', async () => {
    bot.api.sendMessage.mockReturnValue(new Promise(() => {})); // Tidak pernah selesai
    const res = await request(app).post('/api/topics').set(adminHeader).send(validTopicPayload);
    expect(res.status).toBe(201);
  });
});

describe('Integration: command Telegram', () => {
  it('/start menampilkan daftar perintah untuk admin', async () => {
    await bot.handleUpdate(messageUpdate('/start'));
    expect(sent()[0].text).toContain('/topik');
    expect(sent()[0].text).toContain('/statistik');
  });

  it('/start untuk selain admin hanya menampilkan chat ID miliknya', async () => {
    await bot.handleUpdate(messageUpdate('/start', STRANGER_CHAT_ID));
    expect(sent()[0]).toMatchObject({ chat_id: STRANGER_CHAT_ID });
    expect(sent()[0].text).toContain(String(STRANGER_CHAT_ID));
    expect(sent()[0].text).not.toContain('/topik');
  });

  it('/topik menampilkan seluruh topik dari database', async () => {
    await bot.handleUpdate(messageUpdate('/topik'));
    allTopics.forEach((t) => expect(sent()[0].text).toContain(`#${t.id} ${t.nama}`));
  });

  it('/topik <kata> memakai pencarian katalog', async () => {
    Topic.findAll.mockResolvedValue([topicOop]);
    await bot.handleUpdate(messageUpdate('/topik oop'));
    expect(Topic.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: expect.anything() }));
    expect(sent()[0].text).toContain('1 topik cocok dengan "oop"');
  });

  it('/topik dengan kata terlalu panjang dibalas peringatan tanpa query', async () => {
    await bot.handleUpdate(messageUpdate(`/topik ${'a'.repeat(101)}`));
    expect(Topic.findAll).not.toHaveBeenCalled();
    expect(sent()[0].text).toContain('maksimal 100 karakter');
  });

  it('/statistik menampilkan ringkasan', async () => {
    await bot.handleUpdate(messageUpdate('/statistik'));
    expect(sent()[0].text).toContain('Topik di katalog: 3');
  });

  it.each(['/topik', '/statistik'])('%s ditolak untuk selain admin tanpa mengambil data', async (command) => {
    await bot.handleUpdate(messageUpdate(command, STRANGER_CHAT_ID));
    expect(Topic.findAll).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(1);
    expect(sent()[0].text).toContain('hanya untuk admin');
  });

  it.each(['/topik', '/statistik'])('%s memberi pesan umum jika database gagal', async (command) => {
    Topic.findAll.mockRejectedValue(new Error('detail rahasia'));
    await bot.handleUpdate(messageUpdate(command));
    expect(sent()[0].text).toContain('gagal diambil');
    expect(sent()[0].text).not.toContain('rahasia');
  });

  it('kegagalan membalas tidak mematikan bot', async () => {
    bot.api.sendMessage.mockRejectedValue(new Error('timeout'));
    await expect(bot.handleUpdate(messageUpdate('/start'))).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith('Handler Telegram gagal:', 'timeout');
  });
});
