const express = require('express');
const path = require('path');
const config = require('./config/app');
const requestId = require('./middlewares/requestId');
const logger = require('./middlewares/logger');
const routes = require('./routes');
const sequelize = require('./config/database');
const { formatTanggal } = require('./utils/format');
const { loadAdmin } = require('./middlewares/adminAuth');
const securityHeaders = require('./middlewares/securityHeaders');
const { startBot } = require('./bot/bot');

const app = express();
app.disable('x-powered-by'); // Jangan umumkan bahwa server memakai Express

// Konfigurasi View Engine (EJS)
app.set('view engine', 'ejs');
// Frontend (EJS views & asset statis) berada di folder ../frontend
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.set('views', path.join(FRONTEND_DIR, 'views'));

// Helper yang bisa dipanggil langsung dari template EJS
app.locals.formatTanggal = formatTanggal;

// Konfigurasi Middlewares
app.use(securityHeaders); // Header keamanan + Content Security Policy (lapisan tambahan anti-XSS)
app.use(express.static(path.join(FRONTEND_DIR, 'public'))); // File statis (logo, JS, gambar), tidak ikut dicatat
app.use(requestId); // Header X-Request-Id
app.use(logger); // Dipasang sebelum body parser agar request dengan body rusak / terlalu besar ikut tercatat
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Penanda status admin (dari cookie sesi) & menu aktif pada navbar
app.use(loadAdmin);
app.use((req, res, next) => {
  res.locals.activePage = req.path === '/' ? 'home' : req.path.startsWith('/admin') ? 'admin' : '';
  next();
});

// Routing Aplikasi
app.use('/', routes);

// Penanganan 404 (Route tidak ditemukan)
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({
      success: false,
      message: 'API endpoint not found',
    });
  }
  res.status(404).send('404 Not Found - Halaman tidak ditemukan');
});

// Pesan untuk kesalahan dari sisi pengguna (status 4xx) yang dilempar Express / body parser
const CLIENT_ERROR_MESSAGES = {
  'entity.parse.failed': 'Format JSON pada request body tidak valid',
  'entity.too.large': 'Ukuran request terlalu besar',
};

// Penanganan Global Error
app.use((err, req, res, next) => {
  const isApi = req.originalUrl.startsWith('/api');
  const status = err.status || err.statusCode;

  // Kesalahan input pengguna (JSON rusak, body terlalu besar, dll.) dibalas 4xx, bukan 500
  if (status >= 400 && status < 500) {
    const message = CLIENT_ERROR_MESSAGES[err.type] || 'Request tidak valid';
    if (isApi) return res.status(status).json({ success: false, message });
    return res.status(status).send(`${status} - ${message}`);
  }

  // Error tak terduga: detail hanya dicatat di server, tidak dikirim ke pengguna
  console.error(`[${req.id}] Internal server error:`, err);
  if (isApi) {
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
  res.status(500).send('500 - Terjadi kesalahan internal pada server');
});

/**
 * Menyalakan server Express dan mengecek koneksi PostgreSQL.
 * Dipisah dari pembuatan app agar test (Supertest) bisa memakai app
 * tanpa membuka port dan tanpa konek ke database sungguhan.
 */
function start() {
  const server = app.listen(config.port, () => {
    console.log(`====================================================`);
    console.log(`🚀 ${config.appName} berjalan di port ${config.port}`);
    console.log(`🌐 Frontend     : http://localhost:${config.port}`);
    console.log(`📡 API Status   : http://localhost:${config.port}/api/status`);
    console.log(`📚 API Topics   : http://localhost:${config.port}/api/topics`);
    console.log(`🤖 API Chat     : POST http://localhost:${config.port}/api/chat`);
    console.log(`📊 Metrik AI    : http://localhost:${config.port}/api/chat/metrics`);
    console.log(`📈 Metrik HTTP  : http://localhost:${config.port}/api/metrics`);
    console.log(`💓 Health/Ready : http://localhost:${config.port}/health dan /ready`);
    console.log(`💬 AI Tutor     : http://localhost:${config.port}/assistant`);
    console.log(`🕘 Riwayat      : http://localhost:${config.port}/riwayat`);
    console.log(`🔐 Admin        : http://localhost:${config.port}/admin`);
    console.log(`====================================================`);
    startBot(); // Setelah port terbuka, agar proses ganda (port sudah terpakai) tidak ikut polling
  });

  // Cek status koneksi PostgreSQL dan sinkronisasi tabel
  sequelize.authenticate()
    .then(async () => {
      console.log('✅ Koneksi ke database PostgreSQL berhasil.');
      try {
        await sequelize.sync({ alter: true });
        console.log('✅ Sinkronisasi tabel model ke database PostgreSQL selesai.');
      } catch (syncErr) {
        console.warn('⚠️  Peringatan saat sinkronisasi model:', syncErr.message);
      }
    })
    .catch(() => {
      console.warn('⚠️  Peringatan: Belum dapat terhubung ke database PostgreSQL.');
      console.warn('   Pastikan server PostgreSQL aktif dan cek konfigurasi di file .env.');
      console.warn('   (Aplikasi tetap dapat berjalan untuk pengujian status/routing).');
    });

  return server;
}

// Server hanya dinyalakan saat file dijalankan langsung (npm run dev / npm start)
if (require.main === module) {
  start();
}

module.exports = app;
module.exports.start = start;
