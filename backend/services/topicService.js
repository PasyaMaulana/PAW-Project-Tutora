const Topic = require('../models/topicModel');
const { validateTopic, validateSearch } = require('../utils/topicValidator');

/**
 * Logika bisnis katalog topik, ditulis SEKALI (prinsip DRY) dan dipakai bersama oleh:
 * - controllers/topicController.js  (beranda & form Admin)
 * - controllers/apiController.js    (REST API /api/topics)
 *
 * Fungsi create/update/remove mengembalikan { status, ... } dengan status:
 * 'ok' | 'invalid' | 'duplicate' | 'not_found'. Error database tetap dilempar ke controller.
 */
const FIELDS = ['nama', 'kategori', 'deskripsi', 'icon', 'levels'];

const duplicateError = (nama) => `Topik dengan nama "${nama}" sudah ada di katalog`;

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

  const updated = await Topic.updateTopic(topic.id, data);
  if (!updated) return { status: 'not_found' }; // Terhapus oleh admin lain di antara dua query
  return { status: 'ok', topic: updated, data };
}

async function remove(id, source) {
  const topic = await Topic.deleteTopic(id);
  if (!topic) return { status: 'not_found' };
  return { status: 'ok', topic };
}

module.exports = { list, create, update, remove };
