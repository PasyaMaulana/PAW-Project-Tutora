const { formatTanggal } = require('./format');

/**
 * Penyusun teks pesan Telegram. Dipisah dari pengirimannya agar mudah diuji.
 */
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

module.exports = { topicCreated, topicUpdated, topicDeleted };
