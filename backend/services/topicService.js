const Topic = require('../models/topicModel');
const { validateTopic, validateSearch } = require('../utils/topicValidator');
const telegram = require('../utils/telegramNotifier');

/**
 * Logika bisnis katalog topik, ditulis SEKALI (prinsip DRY) dan dipakai bersama oleh:
 * - controllers/topicController.js  (beranda & form Admin)
 * - controllers/apiController.js    (REST API /api/topics)
 * - bot/handlers/topikHandler.js    (command /topik di Telegram)
 *
 * Notifikasi Telegram dipanggil dari sini SETELAH database berhasil diubah, sehingga perubahan
 * dari jalur mana pun otomatis dikabarkan. Pengirimannya tidak ditunggu (tanpa await): Telegram
 * yang lambat atau gagal tidak menghambat dan tidak membatalkan perubahan data.
 *
 * Fungsi create/update/remove mengembalikan { status, ... } dengan status:
 * 'ok' | 'invalid' | 'duplicate' | 'not_found'. Error database tetap dilempar ke controller.
 */
const FIELDS = ['nama', 'kategori', 'deskripsi', 'icon', 'levels'];

const duplicateError = (nama) => `Topik dengan nama "${nama}" sudah ada di katalog`;

/** Nama field yang nilainya benar-benar berubah. */
function changedFields(before, data) {
  return FIELDS.filter((f) => data[f] !== undefined && JSON.stringify(data[f]) !== JSON.stringify(before[f]));
}

/**
 * Daftar topik, atau hasil pencarian jika kata kunci diisi.
 * @returns {Promise<{ q: string, error: string|null, topics: object[] }>}
 */
async function list(keyword) {
  const { q, error } = validateSearch(keyword);
  if (error) return { q, error, topics: [] };
  return { q, error: null, topics: await Topic.search(q) };
}

/**
 * @param {object} body    data dari form / JSON
 * @param {string} source  asal perubahan, ditampilkan di notifikasi
 */
async function create(body, source) {
  const { errors, data } = validateTopic(body || {});
  if (errors.length) return { status: 'invalid', errors };
  if (await Topic.isNameTaken(data.nama)) return { status: 'duplicate', errors: [duplicateError(data.nama)] };

  const topic = await Topic.createTopic(data);
  telegram.notifyTopicCreated({ ...data, id: topic.id }, source);
  return { status: 'ok', topic, data };
}

/**
 * @param {{ partial?: boolean }} options  partial = true untuk update sebagian (PUT API)
 */
async function update(id, body, source, options = {}) {
  const topic = await Topic.getById(id);
  if (!topic) return { status: 'not_found' };

  const { errors, data } = validateTopic(body || {}, options);
  if (errors.length) return { status: 'invalid', errors, topic };
  if (data.nama && (await Topic.isNameTaken(data.nama, topic.id))) {
    return { status: 'duplicate', errors: [duplicateError(data.nama)], topic };
  }

  const before = Object.fromEntries(FIELDS.map((f) => [f, topic[f]]));
  const changes = changedFields(before, data);
  const updated = await Topic.updateTopic(topic.id, data);
  if (!updated) return { status: 'not_found' }; // Terhapus oleh admin lain di antara dua query
  if (changes.length) telegram.notifyTopicUpdated({ ...before, ...data, id: topic.id }, before, changes, source);
  return { status: 'ok', topic: updated, data };
}

async function remove(id, source) {
  const topic = await Topic.deleteTopic(id);
  if (!topic) return { status: 'not_found' };
  telegram.notifyTopicDeleted(topic, source);
  return { status: 'ok', topic };
}

module.exports = { list, create, update, remove };
