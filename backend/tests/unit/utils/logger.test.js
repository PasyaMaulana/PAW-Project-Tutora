import { describe, it, expect, vi, afterEach } from 'vitest';
const fs = require('fs');
const { EventEmitter } = require('events');
const config = require('../../../config/app');
const logger = require('../../../middlewares/logger');
const requestMetrics = require('../../../services/requestMetricsService');
const { initLogFile, escapeMarkdown } = require('../../../middlewares/logger');

/** Response tiruan yang bisa memicu event 'finish' seperti response Express */
function makeRes(statusCode = 200) {
  const res = new EventEmitter();
  res.statusCode = statusCode;
  return res;
}

describe('middlewares/logger', () => {
  afterEach(() => {
    config.fileLogging = false; // Kembalikan ke mode test
  });

  it('tidak menulis ke file saat test otomatis, tetapi metrik tetap dicatat', () => {
    const appendFile = vi.spyOn(fs, 'appendFile');
    requestMetrics.reset();
    const next = vi.fn();
    const res = makeRes();
    logger({ method: 'GET', originalUrl: '/' }, res, next);
    res.emit('finish');
    expect(next).toHaveBeenCalled();
    expect(appendFile).not.toHaveBeenCalled();
    expect(requestMetrics.getSummary().totalRequests).toBe(1);
  });

  it('mencatat method, URL, status, dan IP ke console & file setelah respons selesai', () => {
    config.fileLogging = true;
    const appendFile = vi.spyOn(fs, 'appendFile').mockImplementation(() => {});
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const next = vi.fn();
    const res = makeRes(201);

    logger({ method: 'POST', originalUrl: '/api/topics', ip: '127.0.0.1', id: 'req-1' }, res, next);
    expect(next).toHaveBeenCalled();
    expect(appendFile).not.toHaveBeenCalled(); // Belum dicatat sebelum respons selesai

    res.emit('finish');
    expect(log.mock.calls[0][0]).toContain('POST /api/topics | Status: 201');
    const baris = appendFile.mock.calls[0][1];
    expect(baris).toMatch(/\| POST \| \/api\/topics \| 201 \| [\d.]+ ms \| 127\.0\.0\.1 \| req-1 \|/);
  });

  it('memakai alamat socket bila req.ip tidak tersedia & melaporkan gagal tulis file', () => {
    config.fileLogging = true;
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((path, data, cb) => cb(new Error('disk penuh')));
    const res = makeRes();

    logger({ method: 'GET', originalUrl: '/', socket: { remoteAddress: '10.1.1.1' } }, res, vi.fn());
    res.emit('finish');

    expect(console.log.mock.calls[0][0]).toContain('IP: 10.1.1.1');
    expect(console.error).toHaveBeenCalledWith('Failed to write to log file:', 'disk penuh');
  });

  it('escapeMarkdown mengamankan karakter "|" agar tabel Markdown tidak rusak', () => {
    expect(escapeMarkdown('/api?a=1|2')).toBe('/api?a=1%7C2');
    expect(escapeMarkdown(undefined)).toBe('');
  });

  describe('initLogFile', () => {
    it('membuat folder logs dan header tabel jika file belum ada', () => {
      const mkdir = vi.spyOn(fs, 'mkdirSync').mockImplementation(() => {});
      vi.spyOn(fs, 'existsSync').mockReturnValue(false);
      const write = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {});

      initLogFile();

      expect(mkdir).toHaveBeenCalledWith(config.logDir, { recursive: true });
      expect(write.mock.calls[0][1]).toContain('| Timestamp (WIB) | Method |');
    });

    it('tidak menimpa file log yang sudah ada', () => {
      vi.spyOn(fs, 'mkdirSync').mockImplementation(() => {});
      vi.spyOn(fs, 'existsSync').mockReturnValue(true);
      const write = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {});
      initLogFile();
      expect(write).not.toHaveBeenCalled();
    });

    it('tidak menghentikan aplikasi jika folder log gagal dibuat', () => {
      vi.spyOn(fs, 'mkdirSync').mockImplementation(() => { throw new Error('akses ditolak'); });
      expect(() => initLogFile()).not.toThrow();
      expect(console.error).toHaveBeenCalledWith('Warning: Failed to initialize log file:', 'akses ditolak');
    });
  });
});
