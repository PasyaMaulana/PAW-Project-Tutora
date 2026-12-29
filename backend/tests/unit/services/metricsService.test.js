import { describe, it, expect, vi, afterEach } from 'vitest';
const fs = require('fs');
const config = require('../../../config/app');
const metrics = require('../../../services/metricsService');

const baris = (data) => data.map((d) => JSON.stringify(d)).join('\n') + '\n';

describe('services/metricsService (Success Metrics PRD)', () => {
  afterEach(() => {
    config.fileLogging = false;
  });

  describe('record', () => {
    it('tidak menulis file saat test otomatis', () => {
      const appendFile = vi.spyOn(fs, 'appendFile');
      metrics.record({ mode: 'ask', success: true, statusCode: 200, durationMs: 1000 });
      expect(appendFile).not.toHaveBeenCalled();
    });

    it('mencatat satu baris JSON tanpa isi pertanyaan (privasi)', () => {
      config.fileLogging = true;
      const appendFile = vi.spyOn(fs, 'appendFile').mockImplementation(() => {});

      metrics.record({ mode: 'quiz', success: true, statusCode: 200, durationMs: 1234.6, model: 'm1', sessionId: 'sesi-1' });

      const data = JSON.parse(appendFile.mock.calls[0][1]);
      expect(data).toMatchObject({ mode: 'quiz', success: true, statusCode: 200, durationMs: 1235, model: 'm1', sessionId: 'sesi-1' });
      expect(data).not.toHaveProperty('message');
    });

    it('melaporkan error jika file metrik gagal ditulis', () => {
      config.fileLogging = true;
      vi.spyOn(fs, 'appendFile').mockImplementation((p, d, cb) => cb(new Error('read-only')));
      metrics.record({ mode: 'ask', success: false, statusCode: 503, durationMs: 10 });
      expect(console.error).toHaveBeenCalledWith('Failed to write chat metrics:', 'read-only');
    });
  });

  describe('getSummary', () => {
    it('menghitung M-01, M-02, dan M-03 dari log', () => {
      vi.spyOn(fs, 'readFileSync').mockReturnValue(
        baris([
          { mode: 'ask', success: true, durationMs: 2000, sessionId: 's1' },
          { mode: 'quiz', success: true, durationMs: 3000, sessionId: 's1' },
          { mode: 'ask', success: true, durationMs: 12000, sessionId: 's2' },
          { mode: 'ask', success: false, durationMs: 15000, sessionId: 's2' },
        ]) + 'baris-rusak-diabaikan\n'
      );

      const s = metrics.getSummary();

      expect(s.totalRequests).toBe(4);
      expect(s.successRate).toMatchObject({ success: 3, failed: 1, percent: 75 });
      expect(s.responseTime).toMatchObject({ p50Ms: 3000, p90Ms: 12000, withinTargetPercent: 66.7 });
      expect(s.quizUsage).toMatchObject({ sessions: 2, sessionsWithQuiz: 1, percent: 50 });
      expect(s.requestsByMode).toEqual({ ask: 3, quiz: 1 });
    });

    it('mengembalikan nilai kosong jika file metrik belum ada', () => {
      vi.spyOn(fs, 'readFileSync').mockImplementation(() => { throw new Error('ENOENT'); });
      const s = metrics.getSummary();
      expect(s.totalRequests).toBe(0);
      expect(s.responseTime.p90Ms).toBeNull();
      expect(s.successRate.percent).toBeNull();
    });
  });
});
