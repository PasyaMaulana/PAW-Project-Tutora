/**
 * Kumpulan fungsi bantuan (helper) yang dipakai ulang di controller & view.
 */

const DEFAULT_LEVELS = ['Pemula', 'Menengah', 'Lanjut'];

/**
 * Memformat tanggal ke format lokal Indonesia (WIB)
 * @param {Date|string} date
 * @returns {string} Contoh: "10 Nov 2026, 22.50"
 */
function formatTanggal(date) {
  if (!date) return '-';
  return new Date(date).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Menormalkan input tingkat pemahaman menjadi array.
 * Menerima array (dari checkbox form / JSON body) atau string "Pemula, Menengah".
 * @param {string|string[]|undefined} levels
 * @returns {string[]|undefined} undefined jika input kosong
 */
function parseLevels(levels) {
  if (Array.isArray(levels)) return levels.map((l) => String(l).trim()).filter(Boolean);
  if (typeof levels === 'string') return levels.split(',').map((l) => l.trim()).filter(Boolean);
  return undefined;
}

// Nilai maksimal tipe INTEGER di PostgreSQL (kolom id tabel topics)
const MAX_DB_INTEGER = 2147483647;

/**
 * Memvalidasi ID agar berupa bilangan bulat positif dalam batas tipe INTEGER database.
 * Mencegah query sia-sia ke database ketika ID tidak valid (misal: /api/topics/abc
 * atau angka yang sangat besar seperti 99999999999).
 * @param {string|number} id
 * @returns {number|null}
 */
function parseId(id) {
  const angka = Number(id);
  return Number.isInteger(angka) && angka > 0 && angka <= MAX_DB_INTEGER ? angka : null;
}

module.exports = {
  DEFAULT_LEVELS,
  formatTanggal,
  parseLevels,
  parseId,
  MAX_DB_INTEGER,
};
