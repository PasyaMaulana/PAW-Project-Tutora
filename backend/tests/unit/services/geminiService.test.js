import { describe, it, expect, vi, beforeEach } from 'vitest';
const gemini = require('../../../config/gemini');
const Topic = require('../../../models/topicModel');
const {
  askTutor, buildSystemInstruction, hasLongCodeBlock, reviewReply, AIServiceError,
} = require('../../../services/geminiService');
const { allTopics, topicOop, topicPemulaSaja } = require('../../fixtures/topics');
const {
  textResponse, jsonResponse, quizQuestions, quizPayload, evaluationResult, apiError,
} = require('../../fixtures/gemini');

const history = [
  { role: 'user', text: 'Apa itu encapsulation?' },
  { role: 'model', text: 'Encapsulation adalah membungkus data.' },
];

/** Mock pemanggilan Gemini; database topik juga di-mock (tanpa PostgreSQL) */
let generateContent;
beforeEach(() => {
  vi.spyOn(Topic, 'getAll').mockResolvedValue(allTopics);
  generateContent = vi.spyOn(gemini.ai.models, 'generateContent');
});

describe('services/geminiService', () => {
  describe('buildSystemInstruction (prompt engineering)', () => {
    it('memuat daftar topik dari database sebagai context', () => {
      const instr = buildSystemInstruction(allTopics, null, null);
      expect(instr).toContain(topicOop.nama);
      expect(instr).toContain('total 3 topik');
      expect(instr).toContain('Pengguna belum memilih topik tertentu');
    });

    it('memfokuskan pada topik & level yang dipilih', () => {
      const instr = buildSystemInstruction(allTopics, topicOop, 'Lanjut');
      expect(instr).toContain(`Sesi ini membahas topik "${topicOop.nama}"`);
      expect(instr).toContain('Tingkat pemahaman pengguna: Lanjut');
    });

    it('memuat aturan guardrail & penanda di luar konteks', () => {
      const instr = buildSystemInstruction([], null, null);
      expect(instr).toContain('Belum ada topik pembelajaran');
      expect(instr).toContain('[DILUAR_KONTEKS]');
      expect(instr).toContain('DILARANG membuat aplikasi');
    });
  });

  describe('pemeriksaan jawaban (guardrail keluaran)', () => {
    const kode = (n) => '```js\n' + Array.from({ length: n }, (_, i) => `const a${i} = ${i};`).join('\n') + '\n```';

    it('hasLongCodeBlock mendeteksi blok kode lebih dari 40 baris', () => {
      expect(hasLongCodeBlock('Contoh:\n' + kode(45))).toBe(true);
      expect(hasLongCodeBlock('Contoh:\n' + kode(18))).toBe(false);
      expect(hasLongCodeBlock('```js\n' + 'x\n'.repeat(50))).toBe(true); // blok tidak ditutup
      expect(hasLongCodeBlock('tanpa kode')).toBe(false);
    });

    it('reviewReply menghapus penanda penolakan dan menandai out of scope', () => {
      expect(reviewReply('[DILUAR_KONTEKS] Maaf, di luar cakupan.')).toEqual({ reply: 'Maaf, di luar cakupan.', outOfScope: true });
      expect(reviewReply('[DILUAR_KONTEKS]').reply).toContain('tidak dapat menjawab');
    });

    it('reviewReply mengganti jawaban berisi program utuh', () => {
      const hasil = reviewReply(kode(60));
      expect(hasil.outOfScope).toBe(true);
      expect(hasil.reply).toContain('kode yang terlalu panjang');
    });

    it('reviewReply meloloskan jawaban materi biasa', () => {
      expect(reviewReply('Encapsulation adalah...')).toEqual({ reply: 'Encapsulation adalah...', outOfScope: false });
    });
  });

  describe('askTutor - mode tanya jawab (F-02)', () => {
    it('mengirim pertanyaan beserta context dan mengembalikan jawaban', async () => {
      generateContent.mockResolvedValue(textResponse('  Encapsulation adalah...  '));

      const hasil = await askTutor({ message: 'Apa itu encapsulation?', topicId: 4, level: 'Pemula' });

      expect(hasil).toEqual({ mode: 'ask', model: 'model-utama-test', topic: { id: 4, nama: topicOop.nama }, usage: null, reply: 'Encapsulation adalah...' });
      const arg = generateContent.mock.calls[0][0];
      expect(arg.model).toBe('model-utama-test');
      expect(arg.config.systemInstruction).toContain(topicOop.nama);
      expect(arg.contents.at(-1).parts[0].text).toContain('<pertanyaan_pengguna>');
    });

    it('menyertakan riwayat percakapan sebagai context', async () => {
      generateContent.mockResolvedValue(textResponse('Lanjutan'));
      await askTutor({ message: 'Lalu?', history });
      const contents = generateContent.mock.calls[0][0].contents;
      expect(contents).toHaveLength(3);
      expect(contents[1]).toEqual({ role: 'model', parts: [{ text: history[1].text }] });
    });

    it.each(['simplify', 'example'])('mode %s mengirim perintah aksi sistem', async (mode) => {
      generateContent.mockResolvedValue(textResponse('Penjelasan ulang'));
      const hasil = await askTutor({ mode, history });
      expect(hasil.reply).toBe('Penjelasan ulang');
      expect(generateContent.mock.calls[0][0].contents.at(-1).parts[0].text).toContain('<aksi_sistem>');
    });

    it('menandai penolakan dari AI sebagai out_of_scope', async () => {
      generateContent.mockResolvedValue(textResponse('[DILUAR_KONTEKS] Maaf, saya tidak bisa membuat resep.'));
      const hasil = await askTutor({ message: 'Resep rendang?' });
      expect(hasil).toMatchObject({ blocked: true, reason: 'out_of_scope', reply: 'Maaf, saya tidak bisa membuat resep.' });
    });

    it('mengembalikan pesan aman jika jawaban diblokir safety filter', async () => {
      generateContent.mockResolvedValue({ text: '', promptFeedback: { blockReason: 'SAFETY' } });
      const hasil = await askTutor({ message: 'x' });
      expect(hasil).toMatchObject({ blocked: true, reason: 'safety' });
    });

    it('melempar error 502 jika AI tidak memberi jawaban', async () => {
      generateContent.mockResolvedValue({ text: '' });
      await expect(askTutor({ message: 'x' })).rejects.toMatchObject({ statusCode: 502 });
    });
  });

  describe('askTutor - validasi context', () => {
    it('menolak topik yang tidak ada (404)', async () => {
      await expect(askTutor({ message: 'x', topicId: 99 })).rejects.toMatchObject({ statusCode: 404 });
      expect(generateContent).not.toHaveBeenCalled();
    });

    it('menolak level yang tidak tersedia pada topik (400, F-01)', async () => {
      await expect(askTutor({ message: 'x', topicId: topicPemulaSaja.id, level: 'Lanjut' }))
        .rejects.toMatchObject({ statusCode: 400 });
    });

    it('melempar 503 jika database gagal diakses', async () => {
      Topic.getAll.mockRejectedValue(new Error('koneksi putus'));
      await expect(askTutor({ message: 'x' })).rejects.toMatchObject({ statusCode: 503 });
    });

    it('melempar 503 jika API key Gemini belum dikonfigurasi', async () => {
      gemini.isConfigured = false;
      try {
        await expect(askTutor({ message: 'x' })).rejects.toBeInstanceOf(AIServiceError);
      } finally {
        gemini.isConfigured = true;
      }
    });
  });

  describe('askTutor - penanganan error Gemini & model cadangan (F-04)', () => {
    it('mencoba model cadangan jika model utama sibuk (503)', async () => {
      generateContent
        .mockRejectedValueOnce(apiError(503))
        .mockResolvedValueOnce(textResponse('Jawaban dari model cadangan'));

      const hasil = await askTutor({ message: 'Apa itu OOP?' });

      expect(hasil.model).toBe('model-cadangan-test');
      expect(generateContent.mock.calls.map((c) => c[0].model)).toEqual(['model-utama-test', 'model-cadangan-test']);
    });

    it('tidak mencoba ulang jika API key tidak valid (401 -> 503)', async () => {
      generateContent.mockRejectedValue(apiError(401));
      await expect(askTutor({ message: 'x' })).rejects.toMatchObject({ statusCode: 503 });
      expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it.each([
      [Object.assign(new Error('timeout'), { name: 'TimeoutError' }), 504],
      [apiError(429), 429],
      [apiError(404), 503],
      [apiError(500), 503],
      [new Error('jaringan putus'), 502],
    ])('memetakan error Gemini %# ke status yang sesuai', async (err, status) => {
      generateContent.mockRejectedValue(err);
      await expect(askTutor({ message: 'x' })).rejects.toMatchObject({ statusCode: status });
    });
  });

  describe('askTutor - Uji Pemahamanku (F-03)', () => {
    it('menghasilkan tepat 3 pertanyaan dari JSON terstruktur', async () => {
      generateContent.mockResolvedValue(jsonResponse({ questions: [...quizQuestions, 'Pertanyaan keempat'] }));
      const hasil = await askTutor({ mode: 'quiz', history });
      expect(hasil.questions).toEqual(quizQuestions);
      expect(generateContent.mock.calls[0][0].config.responseMimeType).toBe('application/json');
    });

    it('membaca JSON yang dibungkus blok kode', async () => {
      generateContent.mockResolvedValue(textResponse('```json\n' + JSON.stringify({ questions: quizQuestions }) + '\n```'));
      const hasil = await askTutor({ mode: 'quiz', history });
      expect(hasil.questions).toHaveLength(3);
    });

    it('melempar 502 jika AI memberi kurang dari 3 pertanyaan', async () => {
      generateContent.mockResolvedValue(jsonResponse({ questions: ['Satu saja'] }));
      await expect(askTutor({ mode: 'quiz', history })).rejects.toMatchObject({ statusCode: 502 });
    });

    it('melempar 502 jika jawaban AI bukan JSON', async () => {
      generateContent.mockResolvedValue(textResponse('bukan json'));
      await expect(askTutor({ mode: 'quiz', history })).rejects.toMatchObject({ statusCode: 502 });
    });

    it('mengevaluasi jawaban dan menghitung skor', async () => {
      generateContent.mockResolvedValue(jsonResponse(evaluationResult));
      const hasil = await askTutor({ mode: 'evaluate', quiz: quizPayload, history });
      expect(hasil.score).toBe(1);
      expect(hasil.total).toBe(3);
      expect(hasil.results[0]).toMatchObject({ question: quizQuestions[0], answer: quizPayload.answers[0], status: 'benar' });
      expect(generateContent.mock.calls[0][0].contents.at(-1).parts[0].text).toContain('<jawaban_uji>');
    });

    it('menormalkan status & feedback yang tidak valid dari AI', async () => {
      generateContent.mockResolvedValue(jsonResponse({ results: [{ status: 'mantap' }, {}, { status: 'benar', feedback: 'ok' }] }));
      const hasil = await askTutor({ mode: 'evaluate', quiz: quizPayload });
      expect(hasil.results[0]).toMatchObject({ status: 'salah', feedback: 'Tidak ada feedback.' });
      expect(hasil.summary).toBe('');
    });

    it('melempar 502 jika hasil evaluasi tidak lengkap', async () => {
      generateContent.mockResolvedValue(jsonResponse({ results: [] }));
      await expect(askTutor({ mode: 'evaluate', quiz: quizPayload })).rejects.toMatchObject({ statusCode: 502 });
    });
  });
});
