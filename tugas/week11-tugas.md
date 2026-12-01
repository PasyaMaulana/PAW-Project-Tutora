# Tugas Week 11 — Unit Testing, Integration Testing & Code Coverage

Pengujian otomatis aplikasi **Tutora** (backend Express.js) menggunakan **Vitest** sebagai test runner, **Supertest** untuk integration testing endpoint HTTP, dan **@vitest/coverage-v8** untuk mengukur code coverage.

Database PostgreSQL dan Google Gemini API **di-mock** selama pengujian, sehingga test tidak memerlukan koneksi database, tidak memakai kuota Gemini, dan tidak mengubah data aplikasi utama.

## Cara Menjalankan

Semua perintah dijalankan dari folder `backend/`:

```bash
cd backend
npm install

npm run test:unit          # Unit testing
npm run test:integration   # Integration testing
npm run test:coverage      # Seluruh test + laporan code coverage
```

## Ringkasan Pengujian

| Jenis | Lokasi | Yang diuji |
| :--- | :--- | :--- |
| **Unit — utils & middleware** | `backend/tests/unit/utils/` | Validasi topik, guardrail prompt injection & permintaan di luar cakupan, format data, validasi input chat, rate limiter, autentikasi admin, logger, start server |
| **Unit — services** | `backend/tests/unit/services/` | `geminiService` (system instruction, mode tanya jawab/sederhana/contoh/uji/evaluasi, model cadangan, pemetaan error, pemeriksaan jawaban), `metricsService` |
| **Unit — controllers** | `backend/tests/unit/controllers/` | `apiController`, `chatController`, `topicController`, `adminController` (kondisi berhasil & gagal) |
| **Unit — models** | `backend/tests/unit/models/` | Operasi model `Topic` dengan method Sequelize di-mock |
| **Integration — CRUD Topik** | `backend/tests/integration/topics.test.js` | Request API → route → middleware admin → controller → validator → model → response |
| **Integration — Admin** | `backend/tests/integration/admin.test.js` | Login → verifikasi kata sandi → cookie sesi → kelola topik lewat form → logout → batas percobaan login |
| **Integration — Chat AI** | `backend/tests/integration/chat.test.js` | Request chat → validasi input → controller → service Gemini → context database → response |
| **Integration — Halaman Web** | `backend/tests/integration/pages.test.js` | Render halaman EJS, redirect, asset statis, halaman 404 |

Data contoh untuk pengujian disimpan di `backend/tests/fixtures/` dan konfigurasi awal di `backend/tests/setup/test-setup.js`.

---

## Screenshot 1 — Unit Testing

<!-- Tempel screenshot hasil perintah: npm run test:unit -->

---

## Screenshot 2 — Integration Testing

<!-- Tempel screenshot hasil perintah: npm run test:integration -->

---

## Screenshot 3 — Code Coverage

<!-- Tempel screenshot hasil perintah: npm run test:coverage (tabel Statements, Branches, Functions, Lines) -->
