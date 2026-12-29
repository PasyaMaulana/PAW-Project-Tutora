# Tugas Week 15 — Review Kode, Refactoring, Pengujian & Monitoring

Evaluasi menyeluruh aplikasi **Tutora**: review kode bersama asisten, dua sesi refactoring, pengujian end-to-end, load testing, dan analisis log.

## 1. Identitas Project dan Deskripsi Aplikasi

- Kelas / Kelompok: **B** / **Kelompok 4**
- Anggota kelompok:

| No | Nama | NIM |
| :-: | :--- | :--- |
| 1 | Abi Nayana Faiq | 20240140036 |
| 2 | Marchdilo Kemal Hakim | 20240140041 |
| 3 | Khoirul Arif Pratama | 20240140011 |
| 4 | Muhammad Zaki Andika | 20240140048 |
| 5 | Bima Baraja | 20240140015 |
| 6 | Pasya Achmadinedja Maulana | 20240140035 |
| 7 | Rafi Arif Nugroho | 20240140007 |

- Tautan repositori: https://github.com/PasyaMaulana/PAW-Project-Tutora
- Tanggal pengujian: 1 Januari 2027

**Tutora** adalah aplikasi web pembelajaran adaptif berbasis AI untuk mahasiswa. Mahasiswa memilih topik dan tingkat pemahaman, bertanya ke AI Tutor, lalu menguji pemahamannya lewat tiga pertanyaan singkat. Admin mengelola katalog topik lewat halaman khusus dan menerima notifikasi Telegram setiap katalog berubah.

**Teknologi:** Node.js, Express.js 5, EJS, Tailwind CSS, PostgreSQL (Sequelize), Google Gemini, Telegram Bot, Vitest, dan Supertest.

#### Screenshot 1 — Beranda
![Beranda Tutora](../assets/screenshots/week15-beranda.png)

#### Screenshot 2 — AI Tutor
![Halaman AI Tutor](../assets/screenshots/week15-ai-tutor.png)

**Kondisi awal sebelum perubahan:** aplikasi berjalan normal dan seluruh 330 test lulus.

---

## 2. Hasil Review Kode Bersama Asisten

Bagian yang direview adalah struktur folder backend, autentikasi admin, routes, models, dan integrasi Telegram.

| No | Temuan asisten | Tindak lanjut |
| :-: | :--- | :--- |
| 1 | `bot/adminOnly.js` sebaiknya masuk folder middleware atau utils | Dipindah ke `bot/middlewares/adminOnly.js`, karena bentuknya middleware `(ctx, next)` |
| 2 | `config/index.js` diganti menjadi `app` | Diganti menjadi `config/app.js` |
| 3 | Pembuatan token di `middlewares/adminAuth.js` seharusnya di service atau controller | Kata sandi dan token dipindah ke `services/adminAuthService.js`, cookie ke `adminController` |
| 4 | `models/index.js` tidak diperlukan | Dihapus. File ini tidak dipakai aplikasi, hanya oleh satu test |
| 5 | Mengapa `/topics` ada di setiap routes? | Dijelaskan di bawah; tiga redirect lama di `routes/web.js` dihapus |
| 6 | Pengiriman notifikasi Telegram lebih tepat di utils daripada service | Dipindah ke `utils/telegramNotifier.js` |
| 7 | Kemungkinan perlu model lain seperti user atau admin | Tidak ditambahkan, alasannya di bawah |

**Penjelasan rute `/topics`.** Topik adalah data utama aplikasi, dan setiap rute melayani kebutuhan berbeda: `/api/topics` untuk REST API dengan respons JSON, dan `/admin/topics` untuk halaman kelola topik. Keduanya memakai `topicService` yang sama untuk menambah, mengubah, dan menghapus topik, sehingga logikanya tidak ditulis dua kali. Di `routes/web.js` ternyata masih ada tiga redirect dari tautan lama yang tidak lagi dipakai halaman mana pun, sehingga dihapus.

**Alasan tidak menambah model user/admin.** PRD Tutora menetapkan aplikasi tanpa sistem akun. Admin memakai satu kata sandi dari `.env`, dan riwayat belajar disimpan di browser. Model baru akan menjadi tabel yang tidak dipakai.

**Temuan tambahan saat pengujian:**
- Logger dipasang setelah body parser, sehingga request dengan JSON rusak atau terlalu besar tidak pernah tercatat.
- Tiga handler di `apiController` membalas `500` tanpa mencatat penyebabnya di server.

---

## 3. Sesi Refactoring

### Refactoring 1 — Struktur folder dan kode yang tidak dipakai

**Alasan:** letak file belum sesuai tanggung jawabnya, dan ada kode yang tidak lagi dipakai (temuan 1, 2, 4, 5, dan 6).

| Sebelum | Sesudah |
| :--- | :--- |
| `bot/adminOnly.js` | `bot/middlewares/adminOnly.js` |
| `config/index.js` | `config/app.js` |
| `services/telegramService.js` | `utils/telegramNotifier.js` |
| `models/index.js` | dihapus |

Contoh perubahan di `routes/web.js`. Sebelum:

```js
router.get('/', topicController.index);
router.get('/topics', (req, res) => res.redirect('/#katalog'));
// ...
router.get('/topics/create', (req, res) => res.redirect('/admin/topics/create'));
router.get('/topics/:id/edit', (req, res) => res.redirect(`/admin/topics/${encodeURIComponent(req.params.id)}/edit`));
```

Sesudah:

```js
router.get('/', topicController.index);
```

**Hasil:** nama dan letak file sesuai fungsinya. Satu perilaku berubah dengan sengaja: tautan lama `/topics`, `/topics/create`, dan `/topics/:id/edit` sekarang dibalas `404`.

### Refactoring 2 — Pemisahan autentikasi admin

**Alasan:** `middlewares/adminAuth.js` memeriksa kata sandi, membuat token, memasang cookie, sekaligus menjaga rute (temuan 3).

Sebelum, controller mengambil logika login dari middleware:

```js
// controllers/adminController.js
const { isValidPassword, startSession, endSession } = require('../middlewares/adminAuth');
// ...
startSession(req, res);
```

Sesudah, setiap file memiliki satu tanggung jawab:

```js
// controllers/adminController.js
const { isValidPassword, createSessionToken } = require('../services/adminAuthService');
// ...
res.cookie(adminConfig.cookieName, createSessionToken(), { ...cookieOptions(req), maxAge: adminConfig.sessionMaxAgeMs });
```

| File | Tanggung jawab |
| :--- | :--- |
| `services/adminAuthService.js` | Memeriksa kata sandi, membuat dan memeriksa token. Tidak mengenal `req`/`res` |
| `controllers/adminController.js` | Alur login/logout, memasang dan menghapus cookie |
| `middlewares/adminAuth.js` | Menjaga halaman dan REST API admin |

**Hasil:** cara login, isi cookie, dan masa berlaku sesi tidak berubah.

### Perbaikan tambahan — Logging dan monitoring

Logger dipindah ke depan body parser, error `500` di `apiController` sekarang dicatat, dan setiap baris log memuat request ID. Endpoint yang ditambahkan:

| Endpoint | Fungsi |
| :--- | :--- |
| `GET /health` | Proses server masih hidup |
| `GET /ready` | Server dan database siap. `503` jika database tidak terhubung |
| `GET /api/metrics` | Total request, p50/p95/p99, status HTTP, error 4xx/5xx, memori |

Contoh baris di `backend/logs/logger.md`:

```text
| 01/01/27, 14.47.18 | GET | /health | 200 | 0.2 ms | ::1 | req-e58e75bf-25d9-4cac-866d-c2105a7f4564 |
```

---

## 4. Hasil Pengujian Ulang Setelah Refactoring

### Test otomatis

| Tahap | Test lulus | Gagal |
| :--- | :-: | :-: |
| Kondisi awal | 330 | 0 |
| Setelah refactoring 1 | 329 | 0 |
| Setelah refactoring 2 | 331 | 0 |
| Setelah monitoring & load test | 337 | 0 |

Jumlah test turun satu pada tahap pertama karena test untuk `models/index.js` ikut dihapus.

### Pengujian pada server yang berjalan

Server dijalankan dengan PostgreSQL dan Gemini sungguhan, lalu diakses lewat HTTP. Telegram dinonaktifkan selama pengujian agar admin tidak menerima notifikasi uji; integrasinya diuji lewat test otomatis.

| No | Skenario | Hasil | Status |
| :-: | :--- | :--- | :-: |
| 1 | Membuka `/`, `/assistant`, `/riwayat`, `/health`, `/ready` | `200` | Berhasil |
| 2 | Membuka `/admin/topics` tanpa login | Diarahkan ke halaman login | Berhasil |
| 3 | Login dengan kata sandi salah | `401` | Berhasil |
| 4 | Login dengan kata sandi benar | Cookie sesi dipasang, masuk ke Kelola Topik | Berhasil |
| 5 | Menambah topik dengan isian kosong | Ditolak, jumlah topik tetap 12 | Berhasil |
| 6 | Menambah topik yang valid | Tersimpan di database | Berhasil |
| 7 | Menambah topik dengan nama yang sama | Ditolak dengan pesan nama sudah ada | Berhasil |
| 8 | Mengubah lalu menghapus topik | Data berubah, lalu jumlah topik kembali 12 | Berhasil |
| 9 | `POST /api/topics` tanpa `X-Admin-Key` | `401` | Berhasil |
| 10 | Chat kosong dan JSON rusak | `400` | Berhasil |
| 11 | Chat berisi prompt injection | Ditolak tanpa memanggil Gemini | Berhasil |
| 12 | Bertanya "Apa itu HTTP?" ke AI Tutor | Dijawab dalam 14,3 detik | Berhasil, tetapi lambat |
| 13 | Logout | Cookie sesi dihapus | Berhasil |

Aplikasi berjalan tanpa error server setelah refactoring. Kendala waktu respons pada nomor 12 dibahas di bagian 7.

---

## 5. Link Video End-to-End Testing

**Tautan video:** [Video E2E Testing Tutora](https://drive.google.com/file/d/1MVyP4U7cEhCKdynA0HLOeLr5pLAhdjrh/view?usp=sharing)

---

## 6. Konfigurasi dan Hasil Load Testing

Script `backend/scripts/load-test.js` ditulis dengan Node.js tanpa library tambahan dan mengirim request HTTP sungguhan ke server yang berjalan.

```bash
cd backend
npm start            # terminal 1
npm run test:load    # terminal 2
npm run test:load -- --requests 1000 --concurrency 50
```

- Target: `http://localhost:3000`, mode development
- Endpoint: `/health` (respons dasar), `/` (halaman utama), `/api/topics` (query database)
- Perangkat: Intel Core i5-14600KF, RAM 32 GB, Node.js v24. Server dan script berjalan di komputer yang sama
- `POST /api/chat` tidak diuji karena setiap request memakai kuota Gemini

**Pengujian 1: 200 request per endpoint, concurrency 20**

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
| :--- | --: | --: | --: | --: | :--- |
| `/health` | 7,0 ms | 12,0 ms | 15,0 ms | 2.508 | 200: 200 |
| `/` | 34,8 ms | 62,6 ms | 77,1 ms | 516 | 200: 200 |
| `/api/topics` | 11,3 ms | 15,4 ms | 17,7 ms | 1.662 | 200: 200 |

**Pengujian 2: 1.000 request per endpoint, concurrency 50**

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
| :--- | --: | --: | --: | --: | :--- |
| `/health` | 11,6 ms | 19,4 ms | 26,9 ms | 3.828 | 200: 1000 |
| `/` | 77,5 ms | 93,9 ms | 101,8 ms | 630 | 200: 1000 |
| `/api/topics` | 22,1 ms | 24,2 ms | 25,0 ms | 2.252 | 200: 1000 |

**Analisis:** halaman utama paling lambat, padahal query database-nya sama dengan `/api/topics`. Selisihnya berasal dari proses render template EJS. Express hanya menyimpan template di cache saat `NODE_ENV=production`, dan pengujian `/` dengan 200 request dan concurrency 20 menunjukkan pengaruhnya:

| Mode | p50 | p95 | RPS |
| :--- | --: | --: | --: |
| Development | 37,1 ms | 73,3 ms | 459 |
| Production (pengukuran 1) | 17,4 ms | 29,6 ms | 1.019 |
| Production (pengukuran 2) | 14,4 ms | 23,8 ms | 1.192 |

Saat di-deploy, aplikasi sebaiknya dijalankan dengan `NODE_ENV=production`.

---

## 7. Analisis Log, Error, dan Kendala

**Load testing:** 3.600 request pada pengujian 1 dan 2 berjalan tanpa error.

**Pengujian end-to-end:** 29 request tercatat di `GET /api/metrics` setelah skenario pada bagian 4 selesai. Semua respons 4xx adalah penolakan yang memang diharapkan.

| Status | Load testing | End-to-end | Keterangan |
| :--- | --: | --: | :--- |
| 200 | 3.600 | 17 | Request berhasil |
| 302 | 0 | 6 | Pengalihan halaman (login, simpan topik, logout) |
| 4xx | 0 | 6 | `400`: 2, `401`: 2, `404`: 2 |
| 5xx | 0 | 0 | Tidak ada server error |
| Timeout / gagal terhubung | 0 | 0 | Tidak ada |

**Error dari log sebelumnya.** `backend/logs/logger.md` juga menyimpan log sejak minggu-minggu sebelumnya, dengan 20 respons 5xx:

| Endpoint | Status | Jumlah |
| :--- | :-: | --: |
| `/api/chat` | 503 | 14 |
| `/api/chat` | 502 | 3 |
| `/api/chat` | 504 | 2 |
| `/api/topics/9` | 500 | 1 |

Hampir semuanya berasal dari `/api/chat`, yang bergantung pada layanan Gemini. Log lama hanya memuat status tanpa penyebab, sehingga sulit ditelusuri. Sekarang setiap baris memiliki request ID yang sama dengan log error di terminal untuk REST API dan error tak terduga.

**Kendala yang ditemukan:**
1. **AI Tutor kadang lambat.** Satu pertanyaan membutuhkan 14,3 detik, di atas target PRD (10 detik untuk 90% permintaan). Waktunya dihabiskan menunggu Gemini, sedangkan request lain selesai dalam hitungan milidetik. Aplikasi sudah memiliki batas waktu dan model cadangan.
2. **Form yang ditolak tetap berstatus `200`.** Saat isian topik tidak valid, halaman form ditampilkan kembali dengan pesan kesalahan tetapi berstatus `200`, sehingga penolakan ini tidak terlihat sebagai 4xx di log. Belum diubah.
3. **Vitest gagal saat dijalankan dari `d:\`.** Semua test gagal dengan pesan `failed to find the runner` jika huruf drive ditulis kecil. Solusinya membuka folder dengan `D:\`.
4. **Git Bash mengubah argumen `/`** menjadi path Windows, sehingga load test sempat menguji alamat yang salah. Script sekarang menolak endpoint yang tidak diawali `/`.

---

## 8. Implementasi JSDoc

JSDoc diterapkan pada fungsi di `services/adminAuthService.js`, `services/requestMetricsService.js`, `utils/statistics.js`, dan `scripts/load-test.js`. Contoh dari `utils/statistics.js`:

```js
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
```

---

## 9. Ringkasan Perubahan README.md dan Dokumentasi Aplikasi

- **Struktur folder** disesuaikan dengan hasil refactoring dan file baru.
- **Prasyarat** diperbaiki menjadi Node.js v22.12 ke atas, sesuai kebutuhan Vitest dan SDK Gemini.
- **Endpoint** `/health`, `/ready`, dan `/api/metrics` ditambahkan.
- **Load testing** dijelaskan beserta perintah dan opsinya.
- **Logging & Monitoring** menjelaskan request ID, isi log, dan contoh respons metrik.
- **Diagram UML** (class, component, package, sequence, dan state) disesuaikan dengan pemisahan autentikasi admin dan monitoring.
