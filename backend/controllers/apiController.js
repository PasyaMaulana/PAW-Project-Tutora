const Topic = require('../models/topicModel');
const topicService = require('../services/topicService');
const config = require('../config/app');
const sequelize = require('../config/database');

const SOURCE = 'REST API'; // Ditampilkan di notifikasi Telegram
// Hasil topicService -> kode status HTTP
const HTTP_STATUS = { invalid: 400, not_found: 404, duplicate: 409 };

/** Membalas hasil topicService yang tidak berhasil. */
function sendFailure(res, { status, errors }, id) {
  const message = status === 'not_found' ? `Topik dengan ID ${id} tidak ditemukan` : errors.join('. ');
  return res.status(HTTP_STATUS[status]).json({ success: false, message, ...(status === 'invalid' ? { errors } : {}) });
}

/**
 * GET /api/status
 * Memeriksa status kesehatan server dan koneksi database
 */
exports.status = async (req, res) => {
  let dbStatus = 'connected';
  try {
    await sequelize.authenticate();
  } catch (err) {
    dbStatus = 'disconnected';
  }

  res.json({
    status: 'ok',
    app: config.appName,
    version: config.appVersion,
    serverTime: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
    database: {
      dialect: 'postgresql',
      status: dbStatus,
    },
  });
};

/**
 * GET /api/topics  atau  GET /api/topics?q=kata
 * Mengambil seluruh topik, atau hasil pencarian jika parameter q dikirim
 */
exports.getAll = async (req, res) => {
  try {
    const { q, error, topics: data } = await topicService.list((req.query || {}).q);
    if (error) return res.status(400).json({ success: false, message: error });

    res.json({
      success: true,
      ...(q ? { query: q } : {}),
      total: data.length,
      data,
    });
  } catch (err) {
    console.error(`[${req.id}] API list topic error:`, err.message);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data dari database',
    });
  }
};

/**
 * GET /api/topics/:id
 * Mengambil detail satu data berdasarkan ID
 */
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const topic = await Topic.getById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: `Topik dengan ID ${id} tidak ditemukan`,
      });
    }

    res.json({
      success: true,
      data: topic,
    });
  } catch (err) {
    console.error(`[${req.id}] API get topic error:`, err.message);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail data dari database',
    });
  }
};

/**
 * POST /api/topics  (khusus admin: header X-Admin-Key)
 * Menambahkan topik baru ke katalog
 */
exports.create = async (req, res) => {
  try {
    const result = await topicService.create(req.body, SOURCE);
    if (result.status !== 'ok') return sendFailure(res, result);

    res.status(201).json({
      success: true,
      message: 'Data topik berhasil ditambahkan ke database',
      data: result.topic,
    });
  } catch (err) {
    console.error(`[${req.id}] API create topic error:`, err.message);
    res.status(500).json({ success: false, message: 'Gagal menambahkan data ke database' });
  }
};

/**
 * PUT /api/topics/:id  (khusus admin: header X-Admin-Key)
 * Memperbarui sebagian atau seluruh data topik berdasarkan ID
 */
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await topicService.update(id, req.body, SOURCE, { partial: true });
    if (result.status !== 'ok') return sendFailure(res, result, id);

    res.json({
      success: true,
      message: 'Data topik berhasil diperbarui di database',
      data: result.topic,
    });
  } catch (err) {
    console.error(`[${req.id}] API update topic error:`, err.message);
    res.status(500).json({ success: false, message: 'Gagal memperbarui data di database' });
  }
};

/**
 * DELETE /api/topics/:id  (khusus admin: header X-Admin-Key)
 * Menghapus data berdasarkan ID dari database
 */
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await topicService.remove(id, SOURCE);
    if (result.status !== 'ok') return sendFailure(res, result, id);

    res.json({
      success: true,
      message: `Topik dengan ID ${id} berhasil dihapus dari database`,
      data: result.topic,
    });
  } catch (err) {
    console.error(`[${req.id}] API delete topic error:`, err.message);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus data dari database',
    });
  }
};
