import { describe, it, expect, vi } from 'vitest';
const app = require('../../../app');
const sequelize = require('../../../config/database');
const db = require('../../../models');
const Topic = require('../../../models/topicModel');

/** Menunggu promise koneksi database di dalam start() selesai */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('app.js - start() menyalakan server', () => {
  it('membuka port, terhubung ke database, lalu sinkronisasi tabel', async () => {
    const server = { close: vi.fn() };
    const listen = vi.spyOn(app, 'listen').mockImplementation((port, cb) => { cb(); return server; });
    vi.spyOn(sequelize, 'authenticate').mockResolvedValue();
    const sync = vi.spyOn(sequelize, 'sync').mockResolvedValue();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(app.start()).toBe(server);
    await flush();

    expect(listen).toHaveBeenCalledWith(expect.anything(), expect.any(Function));
    expect(sync).toHaveBeenCalledWith({ alter: true });
    expect(log.mock.calls.flat().join(' ')).toContain('Koneksi ke database PostgreSQL berhasil');
  });

  it('tetap berjalan dengan peringatan jika sinkronisasi tabel gagal', async () => {
    vi.spyOn(app, 'listen').mockImplementation(() => ({}));
    vi.spyOn(sequelize, 'authenticate').mockResolvedValue();
    vi.spyOn(sequelize, 'sync').mockRejectedValue(new Error('kolom bentrok'));
    vi.spyOn(console, 'log').mockImplementation(() => {});

    app.start();
    await flush();

    expect(console.warn).toHaveBeenCalledWith('⚠️  Peringatan saat sinkronisasi model:', 'kolom bentrok');
  });

  it('tetap berjalan dengan peringatan jika database tidak bisa dihubungi', async () => {
    vi.spyOn(app, 'listen').mockImplementation(() => ({}));
    vi.spyOn(sequelize, 'authenticate').mockRejectedValue(new Error('ECONNREFUSED'));

    app.start();
    await flush();

    expect(console.warn.mock.calls.flat().join(' ')).toContain('Belum dapat terhubung ke database PostgreSQL');
  });
});

describe('models/index.js', () => {
  it('mengekspor koneksi Sequelize dan model Topic', () => {
    expect(db.sequelize).toBe(sequelize);
    expect(db.Topic).toBe(Topic);
  });
});
