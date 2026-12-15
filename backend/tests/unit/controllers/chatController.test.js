import { describe, it, expect, vi, beforeEach } from 'vitest';
const gemini = require('../../../config/gemini');
const Topic = require('../../../models/topicModel');
const metrics = require('../../../services/metricsService');
const chatController = require('../../../controllers/chatController');
const { allTopics, topicOop } = require('../../fixtures/topics');
const { textResponse } = require('../../fixtures/gemini');

function makeRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    render: vi.fn(),
  };
}

beforeEach(() => {
  vi.spyOn(Topic, 'getAll').mockResolvedValue(allTopics);
});

describe('controllers/chatController', () => {
  describe('chat (POST /api/chat)', () => {
    it('mengembalikan jawaban AI tanpa membocorkan nama model', async () => {
      vi.spyOn(gemini.ai.models, 'generateContent').mockResolvedValue(textResponse('Encapsulation adalah...'));
      const record = vi.spyOn(metrics, 'record');
      const res = makeRes();

      await chatController.chat({ chat: { mode: 'ask', message: 'Apa itu?', topicId: 4, level: 'Pemula', history: [], sessionId: 's-123' } }, res);

      const body = res.json.mock.calls[0][0];
      expect(body).toEqual({
        success: true,
        data: { mode: 'ask', topic: { id: 4, nama: topicOop.nama }, reply: 'Encapsulation adalah...', level: 'Pemula' },
        meta: { durationMs: expect.any(Number), provider: 'Google Gemini', usage: null },
      });
      expect(record).toHaveBeenCalledWith(expect.objectContaining({ mode: 'ask', success: true, statusCode: 200, sessionId: 's-123' }));
    });

    it('memetakan AIServiceError ke status HTTP yang sesuai', async () => {
      const res = makeRes();
      await chatController.chat({ chat: { mode: 'ask', message: 'x', topicId: 99, history: [] } }, res);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json.mock.calls[0][0]).toMatchObject({ success: false, message: 'Topik dengan ID 99 tidak ditemukan' });
    });

    it('mengembalikan 500 dengan pesan umum untuk error tak terduga', async () => {
      vi.spyOn(gemini.ai.models, 'generateContent').mockResolvedValue(null); // memicu TypeError di service
      const record = vi.spyOn(metrics, 'record');
      const res = makeRes();

      await chatController.chat({ chat: { mode: 'quiz', history: [], level: null } }, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0].message).toBe('Terjadi kesalahan saat memproses permintaan');
      expect(record).toHaveBeenCalledWith(expect.objectContaining({ success: false, statusCode: 500 }));
    });
  });

  it('metrics mengembalikan ringkasan Success Metrics', () => {
    vi.spyOn(metrics, 'getSummary').mockReturnValue({ totalRequests: 5 });
    const res = makeRes();
    chatController.metrics({}, res);
    expect(res.json).toHaveBeenCalledWith({ success: true, data: { totalRequests: 5 } });
  });

  describe('page (GET /assistant)', () => {
    it('merender halaman AI Tutor dengan topik & level dari query', async () => {
      const res = makeRes();
      await chatController.page({ query: { topic: '4', level: 'Lanjut' } }, res);
      const [view, locals] = res.render.mock.calls[0];
      expect(view).toBe('assistant');
      expect(locals).toMatchObject({ topics: allTopics, selectedTopicId: 4, selectedLevel: 'Lanjut', activePage: 'assistant' });
    });

    it('memakai level Pemula jika level di query tidak valid & tetap tampil saat database gagal', async () => {
      Topic.getAll.mockRejectedValue(new Error('db mati'));
      const res = makeRes();
      await chatController.page({ query: { level: 'Expert' } }, res);
      expect(res.render.mock.calls[0][1]).toMatchObject({ topics: [], selectedTopicId: null, selectedLevel: 'Pemula' });
    });
  });

  it('historyPage merender halaman Riwayat Belajar', () => {
    const res = makeRes();
    chatController.historyPage({}, res);
    expect(res.render).toHaveBeenCalledWith('history', expect.objectContaining({ activePage: 'history' }));
  });
});
