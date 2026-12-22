const { DataTypes, Op } = require('sequelize');
const sequelize = require('../config/database');
const { parseId } = require('../utils/format');

// Data topik pembelajaran adaptif awal (sebagai referensi & seed data)
const dataAwal = [
  {
    nama: 'Pengembangan Aplikasi Web',
    kategori: 'Web Development',
    deskripsi: 'Cara kerja website dari sisi tampilan dan server, pengolahan data, hingga aplikasi siap dipakai pengguna.',
    icon: 'lucide:globe',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Struktur Data & Algoritma',
    kategori: 'Computer Science',
    deskripsi: 'Cara menyusun data dan langkah penyelesaian masalah agar program berjalan efisien.',
    icon: 'lucide:binary',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Basis Data',
    kategori: 'Database',
    deskripsi: 'Dasar penyimpanan data, perancangan tabel dan relasi, serta pengambilan data dengan SQL.',
    icon: 'lucide:database',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Pemrograman Berorientasi Objek',
    kategori: 'Software Engineering',
    deskripsi: 'Menyusun program dengan class dan object agar kode rapi, mudah dipakai ulang, dan mudah dikembangkan.',
    icon: 'lucide:code-2',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Jaringan Komputer',
    kategori: 'Networking',
    deskripsi: 'Cara perangkat saling terhubung dan bertukar data, dari jaringan lokal hingga internet.',
    icon: 'lucide:network',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Kecerdasan Buatan',
    kategori: 'Artificial Intelligence',
    deskripsi: 'Konsep dasar AI, cara mesin belajar dari data, serta penerapan dan batasannya di kehidupan sehari-hari.',
    icon: 'lucide:bot',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Pemrograman Mobile',
    kategori: 'Mobile Development',
    deskripsi: 'Dasar pembuatan aplikasi ponsel, mulai dari tampilan, navigasi, hingga penyimpanan data.',
    icon: 'lucide:smartphone',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Keamanan Siber',
    kategori: 'Cyber Security',
    deskripsi: 'Mengenal ancaman digital serta cara melindungi data, akun, dan sistem.',
    icon: 'lucide:shield',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Sistem Operasi',
    kategori: 'Computer Science',
    deskripsi: 'Cara sistem operasi mengatur proses, memori, file, dan perangkat keras komputer.',
    icon: 'lucide:cpu',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Data Science',
    kategori: 'Data Science',
    deskripsi: 'Mengumpulkan, membersihkan, menganalisis, dan menyajikan data untuk mendukung keputusan.',
    icon: 'lucide:bar-chart-3',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Desain UI/UX',
    kategori: 'UI/UX Design',
    deskripsi: 'Merancang tampilan dan pengalaman pengguna yang nyaman, jelas, dan mudah dipakai.',
    icon: 'lucide:palette',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
  {
    nama: 'Matematika Diskrit',
    kategori: 'Mathematics',
    deskripsi: 'Logika, himpunan, relasi, kombinatorika, dan graf sebagai dasar ilmu komputer.',
    icon: 'lucide:sigma',
    levels: ['Pemula', 'Menengah', 'Lanjut'],
  },
];

const Topic = sequelize.define('Topic', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nama: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  kategori: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  deskripsi: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  icon: {
    type: DataTypes.STRING,
    defaultValue: 'lucide:book-open',
  },
  levels: {
    type: DataTypes.JSON,
    defaultValue: ['Pemula', 'Menengah', 'Lanjut'],
  },
}, {
  tableName: 'topics',
  timestamps: true,
});

Topic.dataAwal = dataAwal;

// ============================================================================
// Model Database Operations (Memisahkan query database dari Controller)
// ============================================================================

/**
 * Mengambil semua topik dari database PostgreSQL
 */
Topic.getAll = async function () {
  return await Topic.findAll({
    order: [['id', 'ASC']],
  });
};

/**
 * Mencari topik berdasarkan nama, kategori, atau deskripsi (Week 12 - pencegahan SQL Injection).
 *
 * AMAN dari SQL Injection karena memakai query Sequelize (parameterized query):
 * nilai pencarian dikirim ke PostgreSQL TERPISAH dari perintah SQL, sehingga input seperti
 * ' OR '1'='1 diperlakukan sebagai teks yang dicari, bukan bagian dari perintah SQL.
 * Karakter wildcard LIKE (% dan _) dari pengguna juga di-escape agar dicari apa adanya.
 *
 * @param {string} keyword kata pencarian (sudah divalidasi di controller)
 */
Topic.search = async function (keyword) {
  const teks = String(keyword || '').trim();
  if (!teks) return Topic.getAll();

  const pola = `%${teks.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return await Topic.findAll({
    where: {
      [Op.or]: [
        { nama: { [Op.iLike]: pola } },
        { kategori: { [Op.iLike]: pola } },
        { deskripsi: { [Op.iLike]: pola } },
      ],
    },
    order: [['id', 'ASC']],
  });
};

/**
 * Mengambil satu topik berdasarkan ID
 */
Topic.getById = async function (id) {
  const validId = parseId(id);
  if (!validId) return null;
  return await Topic.findByPk(validId);
};

// Kategori bawaan yang selalu muncul sebagai pilihan di form admin
const KATEGORI_BAWAAN = [
  'Web Development',
  'Computer Science',
  'Database',
  'Software Engineering',
  'Networking',
  'Artificial Intelligence',
  'Cyber Security',
];

/**
 * Daftar kategori untuk dropdown form admin: kategori bawaan + kategori yang sudah dipakai di katalog.
 * @returns {Promise<string[]>}
 */
Topic.getCategories = async function () {
  const rows = await Topic.findAll({ attributes: ['kategori'], group: ['kategori'], raw: true });
  const semua = [...KATEGORI_BAWAAN, ...rows.map((r) => r.kategori).filter(Boolean)];
  const unik = [];
  semua.forEach((k) => {
    if (!unik.some((u) => u.toLowerCase() === k.toLowerCase())) unik.push(k);
  });
  return unik.sort((a, b) => a.localeCompare(b, 'id'));
};

/**
 * Mengecek apakah nama topik sudah dipakai (tidak membedakan huruf besar/kecil).
 * @param {string} nama
 * @param {number|null} excludeId  ID topik yang sedang diedit (diabaikan dari pengecekan)
 */
Topic.isNameTaken = async function (nama, excludeId = null) {
  const where = {
    [Op.and]: [sequelize.where(sequelize.fn('lower', sequelize.col('nama')), String(nama).trim().toLowerCase())],
  };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  return (await Topic.count({ where })) > 0;
};

/**
 * Menambahkan topik baru ke database
 */
Topic.createTopic = async function (data) {
  return await Topic.create({
    nama: data.nama,
    kategori: data.kategori,
    deskripsi: data.deskripsi,
    icon: data.icon || 'lucide:book-open',
    levels: data.levels || ['Pemula', 'Menengah', 'Lanjut'],
  });
};

/**
 * Memperbarui data topik berdasarkan ID
 */
Topic.updateTopic = async function (id, data) {
  const topic = await Topic.getById(id);
  if (!topic) return null;

  topic.nama = data.nama !== undefined ? data.nama : topic.nama;
  topic.kategori = data.kategori !== undefined ? data.kategori : topic.kategori;
  topic.deskripsi = data.deskripsi !== undefined ? data.deskripsi : topic.deskripsi;
  topic.icon = data.icon !== undefined ? data.icon : topic.icon;
  topic.levels = data.levels !== undefined ? data.levels : topic.levels;

  await topic.save();
  return topic;
};

/**
 * Menghapus topik berdasarkan ID
 */
Topic.deleteTopic = async function (id) {
  const topic = await Topic.getById(id);
  if (!topic) return null;

  await topic.destroy();
  return topic;
};

module.exports = Topic;

