-- Skema database Tutora (PostgreSQL)
--
-- File ini adalah gambaran struktur tabel. Saat aplikasi berjalan, tabel dibuat otomatis
-- oleh Sequelize dari backend/models/topicModel.js, sehingga file ini tidak wajib dijalankan.
--
-- Buat database terlebih dahulu:
--   CREATE DATABASE tutora_db;

-- Katalog topik pembelajaran: sumber pilihan topik dan konteks AI Tutor.
-- Riwayat chat dan hasil uji tidak disimpan di sini, tetapi di localStorage browser.
CREATE TABLE IF NOT EXISTS topics (
  id          SERIAL PRIMARY KEY,
  nama        VARCHAR(255) NOT NULL,
  kategori    VARCHAR(255) NOT NULL,
  deskripsi   TEXT NOT NULL,
  icon        VARCHAR(255) DEFAULT 'lucide:book-open',
  levels      JSON DEFAULT '["Pemula","Menengah","Lanjut"]',
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL,
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Aturan berikut diperiksa oleh aplikasi (backend/utils/topicValidator.js), bukan oleh database:
--   nama      : wajib, maksimal 150 karakter, tidak boleh kembar
--   kategori  : maksimal 60 karakter, default 'Umum'
--   deskripsi : wajib, maksimal 1000 karakter
--   icon      : format lucide:nama-ikon, maksimal 60 karakter
--   levels    : Pemula, Menengah, atau Lanjut, minimal satu

-- Contoh data. Data awal lengkap diisi dengan: npm run seed
-- INSERT INTO topics (nama, kategori, deskripsi, icon, levels, "createdAt", "updatedAt")
-- VALUES ('Basis Data', 'Database', 'Dasar penyimpanan data, perancangan tabel dan relasi, serta pengambilan data dengan SQL.',
--         'lucide:database', '["Pemula","Menengah","Lanjut"]', NOW(), NOW());
