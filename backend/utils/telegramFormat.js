const { formatTanggal } = require('./format');

/**
 * Penyusun teks pesan Telegram. Dipisah dari pengirimannya agar mudah diuji.
 */
const MAX_MESSAGE = 4000; // Batas Telegram 4096 karakter per pesan
const MAX_VALUE = 200; // Deskripsi panjang dipotong agar notifikasi tetap ringkas

const LABELS = { nama: 'Nama', kategori: 'Kategori', deskripsi: 'Deskripsi', icon: 'Ikon', levels: 'Level' };

function showValue(value) {
  const text = Array.isArray(value) ? value.join(', ') : String(value ?? '-');
  return text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE)}…` : text;
}

const footer = (source, status) => ['', `Sumber: ${source}`, `Waktu: ${formatTanggal(new Date())} WIB`, `Status: ${status}`];

function topicCreated(topic, source) {
  return [
    '🆕 TOPIK BARU',
    '',
    `ID: ${topic.id}`,
    `Nama: ${showValue(topic.nama)}`,
    `Kategori: ${showValue(topic.kategori)}`,
    `Level: ${showValue(topic.levels)}`,
    `Deskripsi: ${showValue(topic.deskripsi)}`,
    ...footer(source, 'Berhasil ditambahkan'),
  ].join('\n');
}

function topicUpdated(topic, before, changes, source) {
  return [
    '✏️ TOPIK DIPERBARUI',
    '',
    `ID: ${topic.id}`,
    `Nama: ${showValue(topic.nama)}`,
    '',
    'Perubahan:',
    ...changes.map((f) => `• ${LABELS[f]}: ${showValue(before[f])} → ${showValue(topic[f])}`),
    ...footer(source, 'Berhasil diperbarui'),
  ].join('\n');
}

function topicDeleted(topic, source) {
  return [
    '🗑️ TOPIK DIHAPUS',
    '',
    `ID: ${topic.id}`,
    `Nama: ${showValue(topic.nama)}`,
    `Kategori: ${showValue(topic.kategori)}`,
    ...footer(source, 'Berhasil dihapus'),
  ].join('\n');
}

/**
 * Balasan /topik. Dipecah menjadi beberapa pesan jika melebihi batas panjang Telegram.
 * @returns {string[]}
 */
function topicList(topics, q) {
  if (!topics.length) return [q ? `Tidak ada topik yang cocok dengan "${q}".` : 'Belum ada topik di katalog.'];

  const messages = [];
  let current = q ? `🔎 ${topics.length} topik cocok dengan "${q}"` : `📚 Katalog Tutora: ${topics.length} topik`;
  topics.forEach((t) => {
    const item = `#${t.id} ${showValue(t.nama)}\n${showValue(t.kategori)} | ${showValue(t.levels)}`;
    if (current.length + item.length + 2 > MAX_MESSAGE) {
      messages.push(current);
      current = item;
    } else {
      current += `\n\n${item}`;
    }
  });
  return [...messages, current];
}

const number = (value) => Number(value).toLocaleString('id-ID');
const orDash = (value, unit = '') => (value === null || value === undefined ? '-' : `${number(value)}${unit}`);

/** Balasan /statistik dari metricsService.getSummary(). */
function statistics(summary, totalTopics) {
  const { successRate, responseTime, quizUsage, tokenUsage } = summary;
  return [
    '📊 Statistik Tutora',
    '',
    `Topik di katalog: ${number(totalTopics)}`,
    `Permintaan ke AI Tutor: ${number(summary.totalRequests)}`,
    `Berhasil: ${number(successRate.success)} (${orDash(successRate.percent, '%')})`,
    `Gagal: ${number(successRate.failed)}`,
    `Median waktu respons: ${orDash(responseTime.p50Ms, ' ms')}`,
    `Sesi yang memakai Uji Pemahamanku: ${number(quizUsage.sessionsWithQuiz)} dari ${number(quizUsage.sessions)}`,
    `Rata-rata token per jawaban: ${orDash(tokenUsage.avgTotalTokens)}`,
  ].join('\n');
}

module.exports = { topicCreated, topicUpdated, topicDeleted, topicList, statistics, MAX_MESSAGE };
