import { describe, it, expect } from 'vitest';
const { formatTanggal, parseLevels, parseId, DEFAULT_LEVELS } = require('../../../utils/format');

describe('utils/format', () => {
  describe('formatTanggal', () => {
    it('mengembalikan "-" jika tanggal kosong', () => {
      expect(formatTanggal(null)).toBe('-');
      expect(formatTanggal(undefined)).toBe('-');
    });

    it('memformat tanggal ke zona waktu WIB', () => {
      const hasil = formatTanggal('2026-11-10T13:44:00.000Z'); // 20:44 WIB
      expect(hasil).toContain('2026');
      expect(hasil).toMatch(/20[.:]44/);
    });
  });

  describe('parseLevels', () => {
    it('merapikan array dari checkbox form', () => {
      expect(parseLevels([' Pemula ', 'Lanjut', ''])).toEqual(['Pemula', 'Lanjut']);
    });

    it('memecah string yang dipisah koma', () => {
      expect(parseLevels('Pemula, Menengah')).toEqual(['Pemula', 'Menengah']);
    });

    it('mengembalikan undefined jika input bukan array/string', () => {
      expect(parseLevels(undefined)).toBeUndefined();
      expect(parseLevels(123)).toBeUndefined();
    });
  });

  describe('parseId', () => {
    it('menerima bilangan bulat positif', () => {
      expect(parseId('5')).toBe(5);
      expect(parseId(12)).toBe(12);
    });

    it('menolak id tidak valid', () => {
      expect(parseId('abc')).toBeNull();
      expect(parseId('0')).toBeNull();
      expect(parseId('-3')).toBeNull();
      expect(parseId('2.5')).toBeNull();
    });
  });

  it('menyediakan tiga tingkat pemahaman default', () => {
    expect(DEFAULT_LEVELS).toEqual(['Pemula', 'Menengah', 'Lanjut']);
  });
});
