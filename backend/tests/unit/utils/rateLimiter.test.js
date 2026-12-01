import { describe, it, expect, vi } from 'vitest';
const rateLimiter = require('../../../middlewares/rateLimiter');

function makeRes() {
  return { set: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
}

const req = { ip: '10.0.0.1' };

describe('middlewares/rateLimiter (F-04)', () => {
  it('mengizinkan permintaan sampai batas maksimal', () => {
    const limiter = rateLimiter({ windowMs: 60000, max: 3 });
    const next = vi.fn();
    for (let i = 0; i < 3; i++) limiter(req, makeRes(), next);
    expect(next).toHaveBeenCalledTimes(3);
  });

  it('menolak permintaan berikutnya dengan 429 dan header Retry-After', () => {
    const limiter = rateLimiter({ windowMs: 60000, max: 2 });
    limiter(req, makeRes(), vi.fn());
    limiter(req, makeRes(), vi.fn());

    const res = makeRes();
    const next = vi.fn();
    limiter(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.set).toHaveBeenCalledWith('Retry-After', expect.any(String));
    expect(res.json.mock.calls[0][0].message).toContain('Terlalu banyak permintaan');
  });

  it('menghitung batas per alamat IP secara terpisah', () => {
    const limiter = rateLimiter({ windowMs: 60000, max: 1 });
    const next = vi.fn();
    limiter({ ip: '1.1.1.1' }, makeRes(), next);
    limiter({ ip: '2.2.2.2' }, makeRes(), next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('mengizinkan lagi setelah jendela waktu berlalu', () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const limiter = rateLimiter({ windowMs: 60000, max: 1 });
    const next = vi.fn();
    limiter(req, makeRes(), next);

    now.mockReturnValue(1_000_000 + 61_000);
    limiter(req, makeRes(), next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('memakai handler kustom bila disediakan (misalnya render halaman login)', () => {
    const handler = vi.fn();
    const limiter = rateLimiter({ windowMs: 60000, max: 1, handler });
    limiter(req, makeRes(), vi.fn());
    const res = makeRes();
    limiter(req, res, vi.fn());
    expect(handler).toHaveBeenCalledWith(req, res, expect.any(Number));
  });

  it('membersihkan data IP lama secara berkala tanpa memblokir IP yang masih aktif', () => {
    vi.useFakeTimers();
    try {
      const limiter = rateLimiter({ windowMs: 60000, max: 1 });
      limiter({ ip: '3.3.3.3' }, makeRes(), vi.fn()); // IP lama (akan dibersihkan)
      vi.advanceTimersByTime(59000);
      limiter({ ip: '4.4.4.4' }, makeRes(), vi.fn()); // IP aktif

      vi.advanceTimersByTime(2000); // pembersihan berjalan pada menit pertama

      const resAktif = makeRes();
      limiter({ ip: '4.4.4.4' }, resAktif, vi.fn());
      expect(resAktif.status).toHaveBeenCalledWith(429); // IP aktif tetap terhitung

      const next = vi.fn();
      limiter({ ip: '3.3.3.3' }, makeRes(), next);
      expect(next).toHaveBeenCalled(); // IP lama sudah bersih
    } finally {
      vi.useRealTimers();
    }
  });

  it('memakai pesan kustom bila disediakan', () => {
    const limiter = rateLimiter({ windowMs: 60000, max: 0, message: 'Pelan-pelan dulu' });
    const res = makeRes();
    limiter(req, res, vi.fn());
    expect(res.json.mock.calls[0][0].message).toBe('Pelan-pelan dulu');
  });
});
