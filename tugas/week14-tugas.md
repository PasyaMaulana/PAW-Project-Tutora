# Tugas Week 14 — Integrasi Telegram Bot

Integrasi **Telegram Bot** dengan aplikasi **Tutora**: admin menerima notifikasi otomatis setiap katalog topik berubah, dan dapat mengambil data aplikasi lewat command Telegram.

## 1. Identitas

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
- Bot: **Tutora Bot** (`@TutoraNotifBot`)
- Tanggal pengujian: 22 Desember 2026

---

## 2. Pembuatan Bot

1. Membuka akun resmi **@BotFather** di Telegram, lalu mengirim `/newbot`.
2. Mengisi nama tampilan dan username yang berakhiran `bot`.
3. Menyimpan token dari BotFather di `backend/.env`.
4. Membuka bot, lalu mengirim `/start` untuk memulai percakapan dan melihat Chat ID.

#### Screenshot 1 — Bot dibuat melalui BotFather
<img width="1420" height="909" alt="image" src="https://github.com/user-attachments/assets/3a1ececd-938c-4334-99d2-7902de776833" />
<img width="1422" height="910" alt="image" src="https://github.com/user-attachments/assets/2d2e49dc-126a-458c-9702-95244142384b" />

**Keterangan:** Bot dibuat dengan `/newbot` di akun resmi @BotFather, dengan nama "Tutora Bot" dan username `TutoraNotifBot`. Bagian pesan yang memuat token tidak ditampilkan.

---

## 3. Konfigurasi

Kredensial disimpan di `backend/.env`, yang masuk `.gitignore` sehingga tidak ikut ke GitHub. Contoh isinya, tanpa nilai rahasia, ada di `backend/.env.example`:

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

| Variabel | Kegunaan |
| :--- | :--- |
| `TELEGRAM_BOT_TOKEN` | Kunci akses bot dari BotFather. Jika kosong, integrasi nonaktif dan aplikasi web tetap berjalan |
| `TELEGRAM_CHAT_ID` | Chat tujuan notifikasi, sekaligus satu-satunya chat yang boleh memakai command admin |

Integrasi memakai paket `node-telegram-bot-api`. Server harus di-restart setelah `.env` diubah.

---

## 4. Implementasi

### Proses bisnis yang dihubungkan

Proses bisnis yang dipilih adalah **pengelolaan katalog topik** (tambah, ubah, hapus), karena proses inilah yang mengubah data di database Tutora. Katalog juga menjadi konteks jawaban AI Tutor, sehingga setiap perubahannya perlu diketahui admin.

```text
Halaman Admin ──► topicController ─┐
                                   ├─► topicService ─► database ─► telegramService ─► Telegram admin
REST API ───────► apiController ───┘        ▲
                                            │
Telegram ─► bot (long polling) ─► /topik ───┘
```

### Pembagian file

| File | Tanggung jawab |
| :--- | :--- |
| `backend/config/telegram.js` | Membuat satu instance bot dari `.env` |
| `backend/services/topicService.js` | Logika bisnis katalog, dipakai bersama oleh web, REST API, dan bot |
| `backend/services/telegramService.js` | Mengirim notifikasi dan menangani kegagalannya |
| `backend/utils/telegramFormat.js` | Menyusun teks pesan |
| `backend/bot/bot.js` | Mendaftarkan command dan menjalankan long polling |
| `backend/bot/adminOnly.js` | Membatasi command untuk admin |
| `backend/bot/handlers/` | Handler `/start`, `/topik`, dan `/statistik` |

### Penerapan DRY

Sebelumnya, validasi dan pengecekan nama ganda ditulis dua kali, di controller web dan controller REST API. Sekarang keduanya memakai `topicService`, sehingga notifikasi cukup dipasang di satu tempat dan berlaku untuk kedua jalur. Command `/topik` memakai fungsi `topicService.list()` yang sama dengan beranda dan `GET /api/topics`, sedangkan `/statistik` memakai ringkasan yang sama dengan `GET /api/chat/metrics`.

### Notifikasi

- Dikirim hanya **setelah** database berhasil diubah. Validasi gagal, nama ganda, dan error database tidak menghasilkan notifikasi.
- Pengirimannya tidak ditunggu, sehingga Telegram yang lambat atau gagal tidak menghambat proses di web.
- Perubahan topik menampilkan nilai lama dan baru. Jika tidak ada nilai yang berubah, notifikasi tidak dikirim.

### Bot command

| Command | Akses | Fungsi |
| :--- | :--- | :--- |
| `/start` | Semua | Admin melihat panduan. Selain admin hanya melihat Chat ID miliknya |
| `/topik` | Admin | Daftar topik dari database. `/topik web` untuk mencari |
| `/statistik` | Admin | Jumlah topik dan ringkasan pemakaian AI Tutor |

### Long polling

Aplikasi terus meminta update ke Telegram (`getUpdates`). Telegram menahan jawaban sampai ada pesan baru atau batas waktu habis, lalu aplikasi meminta lagi. Cara ini berjalan di `localhost` tanpa alamat HTTPS publik, berbeda dengan webhook.

Polling dinyalakan satu kali, setelah server berhasil membuka port. Jika token yang sama dipakai proses lain, Telegram membalas `409 Conflict`. Jika konflik itu tidak hilang, bot berhenti dengan pesan di terminal, sedangkan server web tetap berjalan.

---

## 5. Hasil Notifikasi

#### Screenshot 2 — Menambah topik di halaman Admin
<img width="1919" height="910" alt="image" src="https://github.com/user-attachments/assets/58d7e45b-0b94-4008-a0ff-0869b8b0bdfa" />

#### Screenshot 3 — Notifikasi yang diterima di Telegram
<img width="1424" height="312" alt="image" src="https://github.com/user-attachments/assets/04eb4fce-2fe9-43e3-8612-eee10c682996" />

**Keterangan:** Topik "Pemrograman Mobile dengan Flutter" ditambahkan lewat halaman Admin dan tersimpan di database dengan ID 20. Bot kemudian mengirim pesan "TOPIK BARU" yang memuat ID, nama, kategori, level, dan deskripsi sesuai isian form, beserta sumber perubahan (Halaman Admin) dan waktunya (22 Des 2026, 21.57 WIB).

#### Screenshot 4 — Notifikasi topik diubah dan dihapus
<img width="1424" height="757" alt="image" src="https://github.com/user-attachments/assets/e9cad0c1-81e5-4781-bf01-98a376db417b" />


**Keterangan:** Topik ID 20 diubah lewat halaman Admin pada 22.02 WIB. Notifikasi "TOPIK DIPERBARUI" menampilkan nilai lama dan baru dari kolom yang berubah, yaitu nama dan deskripsi. Setelah topik dihapus, bot mengirim "TOPIK DIHAPUS" yang memuat ID, nama, dan kategori topik tersebut.

---

## 6. Hasil Bot Command

#### Screenshot 5 — `/topik` dan `/statistik`
<img width="1416" height="910" alt="image" src="https://github.com/user-attachments/assets/db91e4f1-4bc8-4f9a-96c6-28e10a50862c" />

**Keterangan:** `/topik` menampilkan 6 topik dari database, dengan ID, nama, dan kategori yang sama dengan hasil `GET /api/topics`. `/statistik` menampilkan 62 permintaan ke AI Tutor, 46 di antaranya berhasil (74,2%), dan median waktu respons 7.497 ms. Angka ini sama dengan `GET /api/chat/metrics`, sehingga respons bot terbukti berasal dari data aplikasi, bukan teks tetap.

---

## 7. Pengujian

### Pengujian manual

| No | Skenario | Hasil yang diharapkan | Hasil |
| :-: | :--- | :--- | :-: |
| 1 | Menambah topik di halaman Admin | Topik tersimpan dan notifikasi diterima | Berhasil |
| 2 | Mengubah lalu menghapus topik | Notifikasi memuat perubahan dan topik yang dihapus | Berhasil |
| 3 | Mengirim `/topik` | Daftar sama dengan katalog aplikasi | Berhasil |
| 4 | Menambah topik saat token salah | Topik tetap tersimpan, error dicatat di terminal | Berhasil |

Penolakan command dari akun selain admin diuji lewat test otomatis di bawah.

#### Screenshot 6 — Topik tetap tersimpan saat Telegram gagal
<img width="1436" height="155" alt="image" src="https://github.com/user-attachments/assets/dbfd7444-06e1-437f-ba0e-a49a8ef6bc70" />
<img width="1918" height="910" alt="image" src="https://github.com/user-attachments/assets/594f3483-5878-40b8-9dbb-9ffeea4b21e1" />

**Keterangan:** Token sengaja dibuat salah, sehingga Telegram menolak bot dengan `401: Unauthorized` dan error dicatat di terminal. Server web tetap berjalan, dan topik "Keamanan Jaringan Dasar" tetap berhasil ditambahkan lewat halaman Admin pada 22 Des 2026, 22.08. Kegagalan Telegram tidak mengganggu proses bisnis utama.

### Pengujian otomatis

Telegram di-mock, sehingga test tidak mengirim pesan sungguhan. Seluruh test backend berjumlah **330**, dan semuanya lulus.

| File | Yang diuji |
| :--- | :--- |
| `backend/tests/integration/telegram.test.js` | Notifikasi dari web dan REST API, tidak ada notifikasi saat proses gagal, topik tetap tersimpan saat Telegram gagal, command, dan penolakan selain admin |
| `backend/tests/unit/services/telegram.test.js` | Konfigurasi kosong, percobaan ulang polling, token salah, konflik `409`, dan pemecahan pesan panjang |

```bash
cd backend
npm test                      # seluruh test
npx vitest run telegram       # hanya test Telegram
```

### Analisis kendala

1. **Username bot sudah dipakai.** `TutoraBot` dan `TutoraAdminBot` ditolak BotFather karena username harus unik. Solusinya memakai `TutoraNotifBot`.
2. **Chat ID belum diketahui di awal.** Notifikasi membutuhkan Chat ID admin. Solusinya, `/start` menampilkan Chat ID pengirim, lalu nilainya disimpan di `.env`.
3. **Perubahan `.env` tidak langsung terbaca.** Nodemon tidak memantau file `.env`, sehingga server harus di-restart manual setelah token atau Chat ID diubah.
4. **Notifikasi yang gagal tidak dikirim ulang.** Error hanya dicatat di terminal, sehingga admin perlu memeriksa katalog jika Telegram sempat bermasalah.

---

## 8. Kesimpulan

Integrasi Telegram Bot pada Tutora berjalan dengan baik. Admin menerima notifikasi setelah perubahan katalog topik tersimpan, dan dapat melihat data aplikasi lewat `/topik` dan `/statistik`. Logika katalog dipusatkan di `topicService`, sehingga web, REST API, dan bot memakai kode yang sama. Saat Telegram gagal dihubungi, topik tetap tersimpan karena pengiriman notifikasi dipisahkan dari proses bisnis utama.
