/**
 * Unit test pendukung evaluasi integrasi AI (Week 13):
 * pengambilan jumlah token dari Gemini, ringkasan token di metrik, dan aturan input ambigu.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
const fs = require('fs');
const config = require('../../../config/app');
const metrics = require('../../../services/metricsService');
const { extractUsage, buildSystemInstruction } = require('../../../services/geminiService');
const { allTopics, topicWeb } = require('../../fixtures/topics');

afterEach(() => {
  config.fileLogging = false;
});

describe('extractUsage (token Gemini)', () => {
  it('membaca token input, output, thinking, dan total dari usageMetadata', () => {
    const usage = extractUsage({
      usageMetadata: { promptTokenCount: 800, candidatesTokenCount: 200, thoughtsTokenCount: 50, totalTokenCount: 1050 },
    });
    expect(usage).toEqual({ inputTokens: 800, outputTokens: 200, thinkingTokens: 50, totalTokens: 1050 });
  });

  it('menghitung total sendiri jika provider tidak mengirim totalTokenCount', () => {
    expect(extractUsage({ usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }).totalTokens).toBe(15);
  });

  it('mengembalikan null jika data token tidak tersedia', () => {
    expect(extractUsage({ text: 'tanpa metadata' })).toBeNull();
    expect(extractUsage(null)).toBeNull();
  });
});

describe('metrik token (GET /api/chat/metrics)', () => {
  it('mencatat jumlah token ke log metrik tanpa isi percakapan', () => {
    config.fileLogging = true;
    const appendFile = vi.spyOn(fs, 'appendFile').mockImplementation(() => {});
    const usage = { inputTokens: 800, outputTokens: 200, thinkingTokens: 0, totalTokens: 1000 };

    metrics.record({ mode: 'ask', success: true, statusCode: 200, durationMs: 2500, usage });

    expect(JSON.parse(appendFile.mock.calls[0][1]).usage).toEqual(usage);
  });

  it('meringkas total dan rata-rata token dari permintaan yang berhasil', () => {
    const baris = [
      { mode: 'ask', success: true, durationMs: 2000, usage: { inputTokens: 800, outputTokens: 200, totalTokens: 1000 } },
      { mode: 'ask', success: true, durationMs: 3000, usage: { inputTokens: 1000, outputTokens: 400, totalTokens: 1400 } },
      { mode: 'ask', success: true, durationMs: 1000 }, // log lama tanpa data token
      { mode: 'ask', success: false, durationMs: 50 },
    ].map((d) => JSON.stringify(d)).join('\n');
    vi.spyOn(fs, 'readFileSync').mockReturnValue(baris);

    expect(metrics.getSummary().tokenUsage).toEqual({
      provider: 'Google Gemini',
      requests: 2,
      totalInputTokens: 1800,
      totalOutputTokens: 600,
      totalTokens: 2400,
      avgInputTokens: 900,
      avgOutputTokens: 300,
      avgTotalTokens: 1200,
    });
  });
});

describe('aturan input ambigu di system instruction', () => {
  it('meminta klarifikasi dengan pilihan dari topik sesi, atau menyebutkan asumsi', () => {
    const instruksi = buildSystemInstruction(allTopics, topicWeb, 'Pemula');
    expect(instruksi).toContain('AMBIGU');
    expect(instruksi).toContain('JANGAN menebak');
    expect(instruksi).toContain('asumsi');
  });
});
