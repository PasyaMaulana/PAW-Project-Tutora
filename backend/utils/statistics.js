/**
 * Menghitung persentil dengan metode nearest-rank. Dipakai bersama oleh metrik AI Tutor,
 * metrik request HTTP, dan script load testing agar cara hitungnya sama.
 * @param {number[]} values - Kumpulan nilai, tidak harus terurut.
 * @param {number} p - Persentil yang dicari, misalnya 95 untuk p95.
 * @returns {number|null} Nilai persentil, atau null jika belum ada data.
 */
function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

module.exports = { percentile };
