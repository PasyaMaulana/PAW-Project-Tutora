# Behavior Diagram Tutora

Pemodelan perilaku aplikasi **Tutora — Pembelajaran Adaptif Berbasis AI untuk Mahasiswa**. Diagram disusun dari sudut pandang fungsionalitas pengguna menuju detail interaksi antarobjek:

| No | Diagram | Pertanyaan yang dijawab |
|---|---|---|
| 2.1 | [Use Case Diagram](#21-use-case-diagram) | Siapa aktornya dan fungsi apa saja yang disediakan sistem? |
| 2.2 | [Activity Diagram](#22-activity-diagram) | Bagaimana alur kerja dan logika setiap use case? |
| 2.3 | [Sequence Diagram](#23-sequence-diagram) | Pesan apa saja yang dikirim antarobjek, dan dalam urutan apa, untuk menjalankan setiap use case? |
| 2.4 | [State Machine Diagram](#24-state-machine-diagram) | Status apa saja yang dilalui sebuah objek akibat suatu kejadian? |

Setiap use case di 2.1 memiliki satu activity diagram di 2.2 dan satu sequence diagram di 2.3 dengan kode yang sama (misalnya UC-03 → 2.2.3 → 2.3.3). Pemodelan struktur (class, object, component, deployment) ada di [structure-diagram.md](../structure/structure-diagram.md).

## Notasi panah

| Diagram | Notasi | Arti | Mermaid |
|---|---|---|---|
| Use case | garis tegas tanpa panah | association: aktor terlibat dalam use case | `---` |
| Use case | garis putus-putus, panah ke use case yang disertakan, label «include» | use case dasar **selalu** menjalankan use case yang disertakan | `-. "«include»" .->` |
| Use case | garis putus-putus, panah ke use case dasar, label «extend» | use case tambahan **boleh** dijalankan dari use case dasar | `-. "«extend»" .->` |
| Activity | garis tegas dengan panah | control flow: urutan aksi | `-->` |
| Activity | label `[kondisi]` pada panah keluar dari belah ketupat | guard: cabang yang diambil bila kondisi benar | `-- "[ya]" -->` |
| Sequence | garis tegas, kepala panah penuh | pesan sinkron (memanggil lalu menunggu) | `->>` |
| Sequence | garis putus-putus, kepala panah penuh | pesan balasan (return) | `-->>` |
| Sequence | kotak `alt` / `opt` / `loop` | combined fragment: percabangan, opsional, perulangan | `alt`, `opt`, `loop` |
| State machine | garis tegas dengan panah dan label `kejadian` | transisi status akibat suatu kejadian | `-->` |

---

## 2.1 Use Case Diagram

Batasan sistem Tutora, para aktor, dan fungsi yang mereka gunakan. Aktor utama berada di kiri, aktor pendukung (Google Gemini) di kanan.

```mermaid
flowchart LR
  MH["«actor»<br/>Mahasiswa"]
  AD["«actor»<br/>Admin"]
  DV["«actor»<br/>Penguji / Developer"]

  subgraph SYS["Sistem Tutora"]
    direction LR
    subgraph KAT["Katalog"]
      UC01(["UC-01 Lihat dan cari katalog topik"])
      UC02(["UC-02 Pilih topik dan tingkat pemahaman"])
    end
    subgraph TUTOR["AI Tutor"]
      UC03(["UC-03 Tanya AI Tutor"])
      UC04(["UC-04 Jelaskan lebih sederhana"])
      UC05(["UC-05 Beri contoh"])
      UC06(["UC-06 Uji Pemahamanku"])
      UC07(["UC-07 Validasi input dan guardrail prompt"])
    end
    subgraph RIW["Riwayat"]
      UC08(["UC-08 Lihat riwayat belajar"])
      UC09(["UC-09 Hapus riwayat belajar"])
    end
    subgraph ADM["Area Admin"]
      UC10(["UC-10 Login admin"])
      UC12(["UC-12 Kelola katalog topik"])
      UC11(["UC-11 Logout admin"])
      UC13(["UC-13 Tambah topik"])
      UC14(["UC-14 Edit topik"])
      UC15(["UC-15 Hapus topik"])
    end
    subgraph UJI["Pengujian"]
      UC16(["UC-16 Lihat metrik AI Tutor"])
      UC17(["UC-17 Jalankan tes unit dan integrasi"])
    end
  end

  GM["«actor»<br/>Google Gemini"]

  MH --- UC01
  MH --- UC02
  MH --- UC03
  MH --- UC08
  AD --- UC10
  AD --- UC12
  DV --- UC16
  DV --- UC17

  UC03 -. "«include»" .-> UC07
  UC04 -. "«extend»" .-> UC03
  UC05 -. "«extend»" .-> UC03
  UC06 -. "«extend»" .-> UC03
  UC04 -. "«include»" .-> UC07
  UC05 -. "«include»" .-> UC07
  UC06 -. "«include»" .-> UC07
  UC09 -. "«extend»" .-> UC08

  UC12 -. "«include»" .-> UC10
  UC11 -. "«extend»" .-> UC12
  UC13 -. "«extend»" .-> UC12
  UC14 -. "«extend»" .-> UC12
  UC15 -. "«extend»" .-> UC12

  UC03 --- GM
  UC04 --- GM
  UC05 --- GM
  UC06 --- GM
```

**Relasi include dan extend:**

| Relasi | Arti |
|---|---|
| UC-03/04/05/06 «include» UC-07 | Setiap permintaan ke AI Tutor **selalu** melewati validasi input dan guardrail prompt injection di server. |
| UC-04/05/06 «extend» UC-03 | Tombol *Jelaskan Lebih Sederhana*, *Beri Contoh*, dan *Uji Pemahamanku* hanya muncul **setelah** ada jawaban tutor, dan boleh dipakai atau tidak. |
| UC-09 «extend» UC-08 | Menghapus riwayat adalah pilihan tambahan saat melihat riwayat. |
| UC-12 «include» UC-10 | Kelola katalog topik **wajib** login. Bila belum ada sesi admin, sistem mengarahkan ke halaman login lebih dulu. |
| UC-11/13/14/15 «extend» UC-12 | Tambah, edit, hapus topik, dan logout adalah aksi opsional dari halaman Kelola Topik. |

---

## 2.2 Activity Diagram

Alur kerja dan logika setiap use case. Bulatan **Mulai** adalah initial node, bulatan ganda **Selesai** adalah activity final node, belah ketupat adalah decision/merge node, dan label `[...]` adalah guard.

### 2.2.1 UC-01 Lihat dan cari katalog topik

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa membuka beranda"]
  A1 --> A2["Mahasiswa mengetik kata kunci lalu klik Cari"]
  A2 --> A3["Sistem memvalidasi kata kunci dengan validateSearch"]
  A3 --> D1{"Kata kunci valid?"}
  D1 -- "[tidak]" --> A4["Tampilkan pesan error pencarian"]
  D1 -- "[ya]" --> A5["Topic.search: cari di nama, kategori, deskripsi"]
  A5 --> D2{"Query database berhasil?"}
  D2 -- "[tidak]" --> A6["Tampilkan pesan katalog gagal dimuat"]
  D2 -- "[ya]" --> D3{"Ada topik yang cocok?"}
  D3 -- "[ya]" --> A7["Tampilkan kartu topik"]
  D3 -- "[tidak]" --> A8["Tampilkan pesan topik tidak ditemukan"]
  A4 --> E((("Selesai")))
  A6 --> E
  A7 --> E
  A8 --> E
```

### 2.2.2 UC-02 Pilih topik dan tingkat pemahaman

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa memilih level pada kartu topik"]
  A1 --> A2["Mahasiswa klik Mulai Bimbingan"]
  A2 --> A3["Browser membuka /assistant?topic=id&level=..."]
  A3 --> A4["Sistem memuat daftar topik dari database"]
  A4 --> D1{"Level di URL termasuk Pemula, Menengah, Lanjut?"}
  D1 -- "[ya]" --> A5["Pakai level dari URL"]
  D1 -- "[tidak]" --> A6["Pakai level Pemula"]
  A5 --> A7["Tampilkan halaman AI Tutor dengan topik dan level terpilih"]
  A6 --> A7
  A7 --> D2{"Mahasiswa mengganti topik?"}
  D2 -- "[tidak]" --> E((("Selesai")))
  D2 -- "[ya]" --> D3{"Sesi saat ini sudah berisi percakapan?"}
  D3 -- "[tidak]" --> A9["Terapkan topik baru, nonaktifkan level yang tidak tersedia"]
  D3 -- "[ya]" --> A8["Tampilkan konfirmasi Mulai sesi baru"]
  A8 --> D4{"Dikonfirmasi?"}
  D4 -- "[tidak]" --> E
  D4 -- "[ya]" --> A10["Simpan sesi lama di riwayat, kosongkan percakapan"]
  A10 --> A9
  A9 --> E
```

### 2.2.3 UC-03 Tanya AI Tutor (include UC-07 Validasi input)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa mengetik pertanyaan lalu klik Kirim"]
  A1 --> D1{"Tidak kosong dan maksimal 1000 karakter?"}
  D1 -- "[tidak]" --> A2["Tampilkan peringatan di bawah kolom input"]
  A2 --> E((("Selesai")))
  D1 -- "[ya]" --> A3["Tampilkan pertanyaan dan indikator memuat"]
  A3 --> A4["Kirim POST /api/chat mode ask"]
  A4 --> D2{"Melebihi batas rate limit?"}
  D2 -- "[ya]" --> X1["Terima 429"]
  D2 -- "[tidak]" --> D3{"Input valid di server?"}
  D3 -- "[tidak]" --> X2["Terima 400"]
  D3 -- "[ya]" --> D4{"Prompt injection atau di luar cakupan?"}
  D4 -- "[ya]" --> B1["Tampilkan balasan penolakan, tidak disimpan ke riwayat"]
  B1 --> E
  D4 -- "[tidak]" --> A5["Ambil daftar topik dari database"]
  A5 --> D5{"Topik ada dan level tersedia?"}
  D5 -- "[tidak]" --> X3["Terima 404 atau 400"]
  D5 -- "[ya]" --> A6["Susun system instruction dari katalog, topik, dan level"]
  A6 --> A7["Panggil Gemini model utama, lalu model cadangan bila gagal"]
  A7 --> D6{"Gemini berhasil?"}
  D6 -- "[tidak]" --> X4["Terima 429, 502, 503, atau 504"]
  D6 -- "[ya]" --> D7{"Jawaban lolos review?"}
  D7 -- "[tidak]" --> B1
  D7 -- "[ya]" --> A8["Catat metrik: durasi, status, jumlah token"]
  A8 --> A9["Tampilkan jawaban, waktu respons, token, dan tombol aksi lanjutan"]
  A9 --> A10["Simpan tanya jawab ke riwayat di localStorage"]
  A10 --> E
  X1 --> M1{" "}
  X2 --> M1
  X3 --> M1
  X4 --> M1
  M1 --> A11["Tampilkan pesan error dan tombol Coba Lagi"]
  A11 --> D8{"Mahasiswa klik Coba Lagi?"}
  D8 -- "[ya]" --> A4
  D8 -- "[tidak]" --> E
```

### 2.2.4 UC-04 Jelaskan lebih sederhana (extend UC-03)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa klik Jelaskan Lebih Sederhana di bawah jawaban tutor"]
  A1 --> A2["Ambil percakapan sesi dari localStorage"]
  A2 --> A3["Kirim POST /api/chat mode simplify beserta history"]
  A3 --> D1{"History berisi jawaban tutor sebelumnya?"}
  D1 -- "[tidak]" --> X1["Terima 400: ajukan pertanyaan terlebih dahulu"]
  D1 -- "[ya]" --> D2{"History mengandung prompt injection?"}
  D2 -- "[ya]" --> B1["Tampilkan balasan penolakan"]
  D2 -- "[tidak]" --> A4["Gemini menyusun ulang penjelasan dengan bahasa lebih sederhana"]
  A4 --> D3{"Berhasil?"}
  D3 -- "[tidak]" --> X2["Tampilkan pesan error dan tombol Coba Lagi"]
  D3 -- "[ya]" --> A5["Tampilkan penjelasan baru dan tombol aksi lanjutan"]
  A5 --> A6["Simpan ke riwayat dengan mode simplify"]
  X1 --> E((("Selesai")))
  B1 --> E
  X2 --> E
  A6 --> E
```

### 2.2.5 UC-05 Beri contoh (extend UC-03)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa klik Beri Contoh di bawah jawaban tutor"]
  A1 --> A2["Ambil percakapan sesi dari localStorage"]
  A2 --> A3["Kirim POST /api/chat mode example beserta history"]
  A3 --> D1{"History berisi jawaban tutor sebelumnya?"}
  D1 -- "[tidak]" --> X1["Terima 400: ajukan pertanyaan terlebih dahulu"]
  D1 -- "[ya]" --> D2{"History mengandung prompt injection?"}
  D2 -- "[ya]" --> B1["Tampilkan balasan penolakan"]
  D2 -- "[tidak]" --> A4["Gemini memberi contoh konkret sesuai topik dan level"]
  A4 --> D3{"Berhasil dan kode contoh tidak terlalu panjang?"}
  D3 -- "[tidak]" --> X2["Tampilkan pesan error atau penolakan"]
  D3 -- "[ya]" --> A5["Tampilkan contoh dan tombol aksi lanjutan"]
  A5 --> A6["Simpan ke riwayat dengan mode example"]
  X1 --> E((("Selesai")))
  B1 --> E
  X2 --> E
  A6 --> E
```

### 2.2.6 UC-06 Uji Pemahamanku (extend UC-03)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa klik Uji Pemahamanku"]
  A1 --> A2["Buka pop-up uji"]
  A2 --> A3["Kirim POST /api/chat mode quiz beserta history"]
  A3 --> D1{"Gemini menghasilkan 3 pertanyaan?"}
  D1 -- "[tidak]" --> X1["Tampilkan pesan error dan tombol Coba Lagi"]
  X1 --> A3
  D1 -- "[ya]" --> A4["Tampilkan pertanyaan ke-n"]
  A4 --> A5["Mahasiswa mengetik jawaban lalu klik Lanjut"]
  A5 --> D2{"Masih ada pertanyaan berikutnya?"}
  D2 -- "[ya]" --> A4
  D2 -- "[tidak]" --> A6["Mahasiswa klik Kirim Jawaban"]
  A6 --> D3{"Semua pertanyaan sudah dijawab?"}
  D3 -- "[tidak]" --> A7["Arahkan ke pertanyaan yang kosong"]
  A7 --> A5
  D3 -- "[ya]" --> A8["Kirim POST /api/chat mode evaluate beserta jawaban"]
  A8 --> D4{"Evaluasi berhasil?"}
  D4 -- "[tidak]" --> X2["Tampilkan error, jawaban tetap tersimpan di pop-up"]
  X2 --> A8
  D4 -- "[ya]" --> A9["Tampilkan skor dan feedback tiap jawaban"]
  A9 --> A10["Simpan hasil uji ke riwayat"]
  A10 --> E((("Selesai")))
```

### 2.2.7 UC-07 Validasi input dan guardrail prompt

Use case ini tidak dijalankan langsung oleh aktor, tetapi disertakan («include») oleh UC-03 sampai UC-06. Alurnya terjadi di middleware `rateLimiter` dan `validateChatInput` sebelum controller dipanggil.

```mermaid
flowchart TD
  S(("Mulai")) --> D0{"Permintaan per IP masih dalam batas per menit?"}
  D0 -- "[tidak]" --> R429["Kirim 429 dan header Retry-After"]
  D0 -- "[ya]" --> D1{"mode termasuk ask, simplify, example, quiz, evaluate?"}
  D1 -- "[tidak]" --> R400["Kirim 400 dan pesan error"]
  D1 -- "[ya]" --> D2{"topicId, level, dan sessionId valid?"}
  D2 -- "[tidak]" --> R400
  D2 -- "[ya]" --> D3{"mode ask: pesan terisi dan maksimal 1000 karakter?"}
  D3 -- "[tidak]" --> R400
  D3 -- "[ya]" --> A1["Sanitasi pesan dan validasi history"]
  A1 --> D4{"mode evaluate: 3 pertanyaan dan 3 jawaban valid?"}
  D4 -- "[tidak]" --> R400
  D4 -- "[ya]" --> D5{"Terdeteksi prompt injection?"}
  D5 -- "[ya]" --> BL["Kirim 200 blocked, alasan injection, tanpa memanggil Gemini"]
  D5 -- "[tidak]" --> D6{"Permintaan di luar cakupan belajar?"}
  D6 -- "[ya]" --> BL2["Kirim 200 blocked, alasan out_of_scope"]
  D6 -- "[tidak]" --> D7{"Aksi lanjutan tanpa jawaban tutor sebelumnya?"}
  D7 -- "[ya]" --> R400
  D7 -- "[tidak]" --> A2["Simpan req.chat lalu lanjut ke chatController"]
  R429 --> E((("Selesai")))
  R400 --> E
  BL --> E
  BL2 --> E
  A2 --> E
```

### 2.2.8 UC-08 Lihat riwayat belajar

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Mahasiswa membuka menu Riwayat"]
  A1 --> A2["Sistem menampilkan halaman /riwayat"]
  A2 --> A3["history.js membaca sesi dari localStorage"]
  A3 --> D1{"Ada sesi tersimpan?"}
  D1 -- "[tidak]" --> A4["Tampilkan keadaan kosong dan ajakan mulai belajar"]
  D1 -- "[ya]" --> A5["Hitung statistik: sesi, tanya jawab, uji pemahaman"]
  A5 --> A6["Tampilkan daftar sesi, terbaru di atas"]
  A6 --> D2{"Mahasiswa membuka salah satu sesi?"}
  D2 -- "[ya]" --> A7["Tampilkan isi sesi berurutan waktu"]
  D2 -- "[tidak]" --> E((("Selesai")))
  A4 --> E
  A7 --> E
```

### 2.2.9 UC-09 Hapus riwayat belajar (extend UC-08)

```mermaid
flowchart TD
  S(("Mulai")) --> D1{"Yang ingin dihapus?"}
  D1 -- "[satu sesi]" --> A1["Klik Hapus Sesi pada kartu sesi"]
  D1 -- "[semua]" --> A2["Klik Hapus Semua"]
  A1 --> A3["Tampilkan dialog konfirmasi"]
  A2 --> A3
  A3 --> D2{"Dikonfirmasi?"}
  D2 -- "[tidak]" --> E((("Selesai")))
  D2 -- "[ya]" --> D3{"Satu sesi?"}
  D3 -- "[ya]" --> A4["deleteSession: hapus sesi dari localStorage"]
  D3 -- "[tidak]" --> A5["clearAll: hapus seluruh riwayat"]
  A4 --> A6["Tampilkan ulang daftar riwayat"]
  A5 --> A6
  A6 --> E
```

### 2.2.10 UC-10 Login admin

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Admin membuka halaman admin"]
  A1 --> D1{"Cookie sesi admin valid?"}
  D1 -- "[ya]" --> A9["Tampilkan halaman Kelola Topik"]
  D1 -- "[tidak]" --> A2["Arahkan ke /admin/login dengan parameter next"]
  A2 --> A3["Admin mengisi kata sandi lalu klik Masuk"]
  A3 --> D2{"Lebih dari 5 percobaan dalam 1 menit?"}
  D2 -- "[ya]" --> A4["Tampilkan pesan tunggu, status 429"]
  A4 --> E((("Selesai")))
  D2 -- "[tidak]" --> D3{"ADMIN_PASSWORD sudah dikonfigurasi?"}
  D3 -- "[tidak]" --> A5["Tampilkan area admin belum dikonfigurasi, status 503"]
  A5 --> E
  D3 -- "[ya]" --> D4{"Kata sandi benar?"}
  D4 -- "[tidak]" --> A6["Tampilkan kata sandi salah, status 401"]
  A6 --> A3
  D4 -- "[ya]" --> A7["Buat cookie sesi HMAC, HttpOnly, berlaku 2 jam"]
  A7 --> A8["Arahkan ke halaman tujuan next"]
  A8 --> A9
  A9 --> E
```

### 2.2.11 UC-11 Logout admin (extend UC-12)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Admin klik Keluar di navbar"]
  A1 --> A2["Kirim POST /admin/logout"]
  A2 --> A3["Hapus cookie sesi admin"]
  A3 --> A4["Arahkan ke beranda dengan pesan sudah keluar"]
  A4 --> A5["Navbar kembali ke tampilan pengunjung biasa"]
  A5 --> E((("Selesai")))
```

### 2.2.12 UC-12 Kelola katalog topik (include UC-10)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Admin membuka /admin/topics"]
  A1 --> D1{"Sesi admin valid?"}
  D1 -- "[tidak]" --> A2["Jalankan UC-10 Login admin"]
  A2 --> A1
  D1 -- "[ya]" --> A3["Ambil semua topik dari database"]
  A3 --> D2{"Berhasil?"}
  D2 -- "[tidak]" --> A4["Tampilkan pesan katalog gagal dimuat"]
  D2 -- "[ya]" --> A5["Tampilkan tabel topik dengan tombol Tambah, Edit, Hapus"]
  A4 --> E((("Selesai")))
  A5 --> D3{"Aksi yang dipilih admin?"}
  D3 -- "[Tambah]" --> U13["Jalankan UC-13 Tambah topik"]
  D3 -- "[Edit]" --> U14["Jalankan UC-14 Edit topik"]
  D3 -- "[Hapus]" --> U15["Jalankan UC-15 Hapus topik"]
  D3 -- "[Keluar]" --> U11["Jalankan UC-11 Logout admin"]
  D3 -- "[selesai]" --> E
  U13 --> A3
  U14 --> A3
  U15 --> A3
  U11 --> E
```

### 2.2.13 UC-13 Tambah topik (extend UC-12)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Admin klik Tambah Topik"]
  A1 --> A2["Tampilkan form, daftar kategori diambil dari database"]
  A2 --> A3["Admin mengisi nama, kategori, deskripsi, ikon, level lalu klik Simpan"]
  A3 --> A4["Validasi data dengan validateTopic"]
  A4 --> D1{"Data valid?"}
  D1 -- "[tidak]" --> A5["Tampilkan form lagi dengan pesan error dan isian lama"]
  A5 --> A3
  D1 -- "[ya]" --> D2{"Nama topik sudah ada di katalog?"}
  D2 -- "[ya]" --> A5
  D2 -- "[tidak]" --> A6["Simpan topik baru ke database"]
  A6 --> D3{"Penyimpanan berhasil?"}
  D3 -- "[tidak]" --> A5
  D3 -- "[ya]" --> A7["Kembali ke daftar topik dengan pesan berhasil ditambahkan"]
  A7 --> E((("Selesai")))
```

### 2.2.14 UC-14 Edit topik (extend UC-12)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Admin klik Edit pada baris topik"]
  A1 --> A2["Cari topik berdasarkan id"]
  A2 --> D1{"Topik ditemukan?"}
  D1 -- "[tidak]" --> A3["Kembali ke daftar dengan pesan topik tidak ditemukan"]
  A3 --> E((("Selesai")))
  D1 -- "[ya]" --> A4["Tampilkan form berisi data topik saat ini"]
  A4 --> A5["Admin mengubah data lalu klik Simpan"]
  A5 --> A6["Validasi data dan cek nama tidak dipakai topik lain"]
  A6 --> D2{"Valid dan nama unik?"}
  D2 -- "[tidak]" --> A7["Tampilkan form lagi dengan pesan error dan isian terakhir"]
  A7 --> A5
  D2 -- "[ya]" --> A8["Perbarui topik di database"]
  A8 --> A9["Kembali ke daftar dengan pesan berhasil diperbarui"]
  A9 --> E
```

### 2.2.15 UC-15 Hapus topik (extend UC-12)

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Admin klik Hapus pada baris topik"]
  A1 --> A2["Tampilkan dialog konfirmasi hapus permanen"]
  A2 --> D1{"Dikonfirmasi?"}
  D1 -- "[tidak]" --> E((("Selesai")))
  D1 -- "[ya]" --> A3["Kirim POST /admin/topics/:id/delete"]
  A3 --> A4["Hapus topik dari database"]
  A4 --> D2{"Topik ditemukan dan terhapus?"}
  D2 -- "[tidak]" --> A5["Kembali ke daftar dengan pesan error"]
  D2 -- "[ya]" --> A6["Kembali ke daftar dengan pesan berhasil dihapus"]
  A5 --> E
  A6 --> E
```

### 2.2.16 UC-16 Lihat metrik AI Tutor

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Developer mengirim GET /api/chat/metrics"]
  A1 --> A2["Baca file logs/chat-metrics.jsonl"]
  A2 --> D1{"File ada dan berisi data?"}
  D1 -- "[tidak]" --> A3["Pakai daftar kosong, semua nilai 0 atau null"]
  D1 -- "[ya]" --> A4["Hitung waktu respons p50 dan p90 serta persen di bawah target"]
  A4 --> A5["Hitung tingkat keberhasilan dan pemakaian Uji Pemahamanku per sesi"]
  A5 --> A6["Hitung total dan rata-rata token Gemini"]
  A3 --> A7["Kirim ringkasan metrik dalam JSON"]
  A6 --> A7
  A7 --> E((("Selesai")))
```

### 2.2.17 UC-17 Jalankan tes unit dan integrasi

```mermaid
flowchart TD
  S(("Mulai")) --> A1["Developer menjalankan npm test"]
  A1 --> A2["Vitest memuat test-setup: env test, API key palsu, rate limit longgar"]
  A2 --> A3["Jalankan tes unit: model, service, controller, utils"]
  A3 --> A4["Jalankan tes integrasi: request ke app lewat Supertest"]
  A4 --> A5["Database dan Gemini diganti mock dengan vi.spyOn"]
  A5 --> D1{"Semua tes lulus?"}
  D1 -- "[ya]" --> A6["Tampilkan ringkasan lulus, coverage bila memakai test:coverage"]
  D1 -- "[tidak]" --> A7["Tampilkan tes yang gagal dan selisih hasil"]
  A7 --> A8["Developer memperbaiki kode"]
  A8 --> A1
  A6 --> E((("Selesai")))
```

---

## 2.3 Sequence Diagram

Urutan pesan antarobjek untuk menjalankan setiap use case. Objek di bagian atas mengacu ke kelas di [Class Diagram](../structure/structure-diagram.md#11-class-diagram).

### 2.3.1 UC-01 Lihat dan cari katalog topik

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser
  participant W as routes/web.js
  participant TC as topicController
  participant TV as topicValidator
  participant T as Topic
  participant DB as PostgreSQL

  M->>B: buka beranda, ketik kata kunci, klik Cari
  B->>W: GET /?q=kata
  W->>TC: index(req, res)
  TC->>TV: validateSearch(q)
  TV-->>TC: q dan error
  alt kata kunci tidak valid
    TC-->>B: HTML beranda dengan pesan error pencarian
  else kata kunci valid
    TC->>T: search(q)
    T->>DB: SELECT ... WHERE nama, kategori, deskripsi ILIKE $1
    alt query berhasil
      DB-->>T: baris topik
      T-->>TC: daftar topik
      TC-->>B: HTML beranda dengan kartu topik
    else database gagal
      DB-->>T: error koneksi
      T-->>TC: error
      TC-->>B: HTML beranda dengan pesan katalog gagal dimuat
    end
  end
  B-->>M: tampilkan hasil
```

### 2.3.2 UC-02 Pilih topik dan tingkat pemahaman

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser (catalog.js, assistant.js)
  participant W as routes/web.js
  participant CC as chatController
  participant T as Topic
  participant LS as HistoryStore

  M->>B: pilih level di kartu, klik Mulai Bimbingan
  B->>W: GET /assistant?topic=1&level=Pemula
  W->>CC: page(req, res)
  CC->>T: getAll()
  T-->>CC: daftar topik
  CC->>CC: cek level termasuk Pemula, Menengah, Lanjut
  CC-->>B: HTML AI Tutor dengan topik dan level terpilih
  B-->>M: halaman AI Tutor
  opt mahasiswa mengganti topik
    M->>B: pilih topik lain
    alt sesi sudah berisi percakapan
      B-->>M: konfirmasi Mulai sesi baru
      M->>B: konfirmasi
      B->>B: resetChat(), sesi lama tetap di riwayat
    end
    B->>B: applyTopicLevels(), nonaktifkan level yang tidak tersedia
    opt mahasiswa mengganti level
      M->>B: pilih level lain
      B->>LS: updateSession(session)
    end
    B-->>M: topik dan level baru aktif
  end
```

### 2.3.3 UC-03 Tanya AI Tutor

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser (assistant.js)
  participant LS as HistoryStore
  participant RL as rateLimiter
  participant V as validateChatInput
  participant C as chatController
  participant S as geminiService
  participant T as Topic
  participant G as Google Gemini
  participant MS as metricsService

  M->>B: ketik pertanyaan, klik Kirim
  B->>B: validasi klien, maksimal 1000 karakter
  B->>LS: toConversation(session)
  LS-->>B: history percakapan
  B->>RL: POST /api/chat mode ask, message, topicId, level, history
  alt melebihi batas per menit
    RL-->>B: 429 dan Retry-After
    B-->>M: pesan error dan tombol Coba Lagi
  else dalam batas
    RL->>V: next()
    V->>V: validasi, sanitizeMessage, isPromptInjection, isOutOfScopeRequest
    alt input tidak valid
      V-->>B: 400 dan pesan error
      B-->>M: pesan error
    else injection atau di luar cakupan
      V-->>B: 200 blocked dan balasan penolakan
      B-->>M: balasan penolakan, tidak disimpan ke riwayat
    else input valid
      V->>C: chat(req, res)
      C->>S: askTutor(req.chat)
      S->>T: getAll()
      T-->>S: daftar topik
      S->>S: buildSystemInstruction(topics, topik, level)
      S->>G: generateContent(model utama)
      opt model utama gagal dan bisa dicoba ulang
        S->>G: generateContent(model cadangan)
      end
      alt Gemini berhasil
        G-->>S: teks jawaban dan usageMetadata
        S->>S: reviewReply(), extractUsage()
        S-->>C: reply, usage, model
        C->>MS: record(success, durationMs, usage)
        C-->>B: 200 data reply dan meta durasi serta token
        B->>LS: addItem(session, qa)
        B-->>M: jawaban, waktu respons, token, tombol aksi lanjutan
      else Gemini gagal atau timeout
        G-->>S: error
        S-->>C: AIServiceError 429, 502, 503, atau 504
        C->>MS: record(success false, statusCode)
        C-->>B: status error dan pesan ramah
        B-->>M: pesan error dan tombol Coba Lagi
      end
    end
  end
```

### 2.3.4 UC-04 Jelaskan lebih sederhana

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser (assistant.js)
  participant LS as HistoryStore
  participant MW as rateLimiter + validateChatInput
  participant C as chatController
  participant S as geminiService
  participant G as Google Gemini

  M->>B: klik Jelaskan Lebih Sederhana
  B->>LS: toConversation(session)
  LS-->>B: history berisi jawaban tutor
  B->>MW: POST /api/chat mode simplify, history
  alt history tanpa jawaban tutor
    MW-->>B: 400 ajukan pertanyaan terlebih dahulu
    B-->>M: pesan error
  else valid
    MW->>C: chat(req, res)
    C->>S: askTutor(mode simplify)
    S->>G: generateContent(aksi sistem: jelaskan lebih sederhana)
    G-->>S: penjelasan versi sederhana
    S-->>C: reply
    C-->>B: 200 reply dan meta
    B->>LS: addItem(session, qa mode simplify)
    B-->>M: penjelasan baru dan tombol aksi lanjutan
  end
```

### 2.3.5 UC-05 Beri contoh

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser (assistant.js)
  participant LS as HistoryStore
  participant MW as rateLimiter + validateChatInput
  participant C as chatController
  participant S as geminiService
  participant G as Google Gemini

  M->>B: klik Beri Contoh
  B->>LS: toConversation(session)
  LS-->>B: history berisi jawaban tutor
  B->>MW: POST /api/chat mode example, history
  alt history tanpa jawaban tutor
    MW-->>B: 400 ajukan pertanyaan terlebih dahulu
    B-->>M: pesan error
  else valid
    MW->>C: chat(req, res)
    C->>S: askTutor(mode example)
    S->>G: generateContent(aksi sistem: beri contoh konkret)
    G-->>S: contoh sesuai topik dan level
    S->>S: reviewReply(), tolak bila blok kode terlalu panjang
    S-->>C: reply
    C-->>B: 200 reply dan meta
    B->>LS: addItem(session, qa mode example)
    B-->>M: contoh dan tombol aksi lanjutan
  end
```

### 2.3.6 UC-06 Uji Pemahamanku

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser (assistant.js, quiz-card.js)
  participant LS as HistoryStore
  participant MW as rateLimiter + validateChatInput
  participant C as chatController
  participant S as geminiService
  participant G as Google Gemini

  M->>B: klik Uji Pemahamanku
  B->>B: buka pop-up uji
  B->>LS: toConversation(session)
  LS-->>B: history
  B->>MW: POST /api/chat mode quiz, history
  MW->>C: chat(req, res)
  C->>S: askTutor(mode quiz)
  S->>G: generateContent(responseSchema pertanyaan)
  G-->>S: JSON berisi 3 pertanyaan
  S-->>C: questions
  C-->>B: 200 questions
  loop untuk setiap pertanyaan (3 kali)
    B-->>M: tampilkan pertanyaan ke-n
    M->>B: ketik jawaban, klik Lanjut
  end
  M->>B: klik Kirim Jawaban
  B->>MW: POST /api/chat mode evaluate, quiz questions dan answers
  MW->>MW: validateQuiz(), cek injection di jawaban
  MW->>C: chat(req, res)
  C->>S: askTutor(mode evaluate)
  S->>G: generateContent(responseSchema evaluasi, temperature 0.2)
  alt evaluasi berhasil
    G-->>S: status dan feedback tiap jawaban
    S-->>C: results, score, total, summary
    C-->>B: 200 hasil evaluasi
    B->>LS: addItem(session, quiz)
    B-->>M: skor dan feedback tiap jawaban
  else evaluasi gagal
    G-->>S: error atau JSON tidak lengkap
    S-->>C: AIServiceError 502
    C-->>B: 502 dan pesan
    B-->>M: pesan error, jawaban tetap ada untuk dikirim ulang
  end
```

### 2.3.7 UC-07 Validasi input dan guardrail prompt

```mermaid
sequenceDiagram
  participant B as Browser
  participant RL as rateLimiter
  participant V as validateChatInput
  participant PG as promptGuard
  participant C as chatController

  B->>RL: POST /api/chat
  RL->>RL: hitung permintaan IP dalam 1 menit
  alt melebihi batas
    RL-->>B: 429 dan Retry-After
  else dalam batas
    RL->>V: next()
    V->>V: cek mode, topicId, level, sessionId, panjang pesan
    V->>PG: sanitizeMessage(message)
    PG-->>V: pesan bersih
    V->>V: validateHistory(), validateQuiz() untuk mode evaluate
    V->>PG: isPromptInjection(message dan history)
    PG-->>V: true atau false
    V->>PG: isOutOfScopeRequest(message)
    PG-->>V: true atau false
    alt ada field tidak valid
      V-->>B: 400 dan pesan error
    else injection
      V-->>B: 200 blocked, reason injection
    else di luar cakupan
      V-->>B: 200 blocked, reason out_of_scope
    else valid
      V->>C: req.chat lalu next()
    end
  end
```

### 2.3.8 UC-08 Lihat riwayat belajar

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant B as Browser
  participant W as routes/web.js
  participant CC as chatController
  participant H as HistoryPage (history.js)
  participant LS as HistoryStore

  M->>B: buka menu Riwayat
  B->>W: GET /riwayat
  W->>CC: historyPage(req, res)
  CC-->>B: HTML halaman riwayat
  B->>H: jalankan history.js
  H->>LS: list()
  LS->>LS: baca localStorage tutora.history.v1
  LS-->>H: daftar sesi, terbaru di atas
  alt belum ada sesi
    H-->>M: tampilan kosong
  else ada sesi
    H->>H: hitung statistik sesi, tanya jawab, uji
    H-->>M: statistik dan daftar sesi
    opt buka satu sesi
      M->>H: klik kartu sesi
      H-->>M: isi sesi berurutan waktu
    end
  end
```

### 2.3.9 UC-09 Hapus riwayat belajar

```mermaid
sequenceDiagram
  actor M as Mahasiswa
  participant H as HistoryPage (history.js)
  participant MD as TutoraModal (modal.js)
  participant LS as HistoryStore

  M->>H: klik Hapus Sesi atau Hapus Semua
  H->>MD: confirm(judul, pesan)
  MD-->>M: dialog konfirmasi
  M->>MD: pilih Hapus atau Batal
  MD-->>H: true atau false
  alt dikonfirmasi
    alt hapus satu sesi
      H->>LS: deleteSession(id)
    else hapus semua
      H->>LS: clearAll()
    end
    LS-->>H: localStorage diperbarui
    H->>H: render()
    H-->>M: daftar riwayat terbaru
  else batal
    H-->>M: tidak ada perubahan
  end
```

### 2.3.10 UC-10 Login admin

```mermaid
sequenceDiagram
  actor A as Admin
  participant B as Browser
  participant R as routes/admin.js
  participant AA as adminAuth
  participant RL as rateLimiter
  participant AC as adminController
  participant AS as adminAuthService

  A->>B: buka /admin/topics
  B->>R: GET /admin/topics
  R->>AA: requireAdmin(req, res, next)
  AA-->>B: 302 ke /admin/login?next=/admin/topics
  B->>R: GET /admin/login
  R->>AC: loginPage(req, res)
  AC-->>B: form login
  A->>B: isi kata sandi, klik Masuk
  B->>R: POST /admin/login password, next
  R->>RL: cek percobaan login IP
  alt lebih dari 5 kali dalam 1 menit
    RL->>AC: loginLimited(req, res, retryAfter)
    AC-->>B: 429 form login dan pesan tunggu
  else dalam batas
    RL->>AC: login(req, res)
    AC->>AS: isValidPassword(password)
    AS-->>AC: hasil timingSafeEqual
    alt kata sandi salah
      AC-->>B: 401 form login dan pesan kata sandi salah
    else kata sandi benar
      AC->>AS: createSessionToken()
      AS-->>AC: token bertanda tangan HMAC
      AC-->>B: Set-Cookie tutora_admin (HttpOnly, 2 jam), 302 ke halaman next
    end
  end
  B-->>A: halaman hasil
```

### 2.3.11 UC-11 Logout admin

```mermaid
sequenceDiagram
  actor A as Admin
  participant B as Browser
  participant R as routes/admin.js
  participant AC as adminController

  A->>B: klik Keluar di navbar
  B->>R: POST /admin/logout
  R->>AC: logout(req, res)
  AC-->>B: clearCookie tutora_admin, 302 ke beranda dengan pesan sudah keluar
  B-->>A: beranda tanpa menu admin
```

### 2.3.12 UC-12 Kelola katalog topik

```mermaid
sequenceDiagram
  actor A as Admin
  participant B as Browser
  participant R as routes/admin.js
  participant AA as adminAuth
  participant AC as adminController
  participant T as Topic

  A->>B: buka menu Kelola Topik
  B->>R: GET /admin/topics dengan cookie sesi
  R->>AA: requireAdmin(req, res, next)
  alt sesi tidak ada atau kedaluwarsa
    AA-->>B: 302 ke /admin/login (UC-10)
  else sesi valid
    AA->>AC: next() ke topicsPage(req, res)
    AC->>T: getAll()
    alt berhasil
      T-->>AC: daftar topik
      AC-->>B: HTML tabel topik dengan tombol Tambah, Edit, Hapus
    else database gagal
      T-->>AC: error
      AC-->>B: HTML dengan pesan katalog gagal dimuat
    end
  end
  B-->>A: halaman Kelola Topik
```

### 2.3.13 UC-13 Tambah topik

```mermaid
sequenceDiagram
  actor A as Admin
  participant B as Browser
  participant R as routes/admin.js + requireAdmin
  participant TC as topicController
  participant TV as topicValidator
  participant T as Topic

  A->>B: klik Tambah Topik
  B->>R: GET /admin/topics/create
  R->>TC: createForm(req, res)
  TC->>T: getCategories()
  T-->>TC: daftar kategori
  TC-->>B: form tambah topik
  A->>B: isi form, klik Simpan
  B->>R: POST /admin/topics
  R->>TC: store(req, res)
  TC->>TV: validateTopic(body)
  TV-->>TC: errors dan data
  opt tidak ada error validasi
    TC->>T: isNameTaken(nama)
    T-->>TC: true atau false
  end
  alt ada error atau nama sudah dipakai
    TC-->>B: form tambah, pesan error, isian lama
  else data valid
    TC->>T: createTopic(data)
    T-->>TC: topik baru
    TC-->>B: 302 ke /admin/topics?success=...
  end
  B-->>A: hasil penyimpanan
```

### 2.3.14 UC-14 Edit topik

```mermaid
sequenceDiagram
  actor A as Admin
  participant B as Browser
  participant R as routes/admin.js + requireAdmin
  participant TC as topicController
  participant TV as topicValidator
  participant T as Topic

  A->>B: klik Edit pada baris topik
  B->>R: GET /admin/topics/:id/edit
  R->>TC: editForm(req, res)
  TC->>T: getById(id)
  alt topik tidak ditemukan
    T-->>TC: null
    TC-->>B: 302 ke /admin/topics?error=...
  else ditemukan
    T-->>TC: topik
    TC-->>B: form edit berisi data topik
    A->>B: ubah data, klik Simpan
    B->>R: POST /admin/topics/:id/update
    R->>TC: update(req, res)
    TC->>T: getById(id)
    T-->>TC: topik
    TC->>TV: validateTopic(body)
    TV-->>TC: errors dan data
    TC->>T: isNameTaken(nama, id)
    T-->>TC: true atau false
    alt ada error atau nama dipakai topik lain
      TC-->>B: form edit, pesan error, isian terakhir
    else valid
      TC->>T: updateTopic(id, data)
      T-->>TC: topik diperbarui
      TC-->>B: 302 ke /admin/topics?success=...
    end
  end
  B-->>A: hasil perubahan
```

### 2.3.15 UC-15 Hapus topik

```mermaid
sequenceDiagram
  actor A as Admin
  participant B as Browser (modal.js)
  participant R as routes/admin.js + requireAdmin
  participant TC as topicController
  participant T as Topic

  A->>B: klik Hapus pada baris topik
  B-->>A: dialog konfirmasi hapus permanen
  A->>B: klik Hapus Topik
  B->>R: POST /admin/topics/:id/delete
  R->>TC: delete(req, res)
  TC->>T: deleteTopic(id)
  alt topik ditemukan
    T-->>TC: topik yang dihapus
    TC-->>B: 302 ke /admin/topics?success=...
  else tidak ditemukan
    T-->>TC: null
    TC-->>B: 302 ke /admin/topics?error=...
  end
  B-->>A: daftar topik terbaru dan pesan
```

### 2.3.16 UC-16 Lihat metrik AI Tutor

```mermaid
sequenceDiagram
  actor D as Penguji / Developer
  participant P as Browser atau Postman
  participant R as routes/chat.js
  participant C as chatController
  participant MS as metricsService
  participant F as logs/chat-metrics.jsonl

  D->>P: kirim GET /api/chat/metrics
  P->>R: GET /api/chat/metrics
  R->>C: metrics(req, res)
  C->>MS: getSummary()
  MS->>F: readFileSync
  F-->>MS: baris JSON per permintaan
  MS->>MS: hitung responseTime p50 dan p90
  MS->>MS: hitung successRate dan quizUsage
  MS->>MS: summarizeTokens()
  MS-->>C: ringkasan metrik
  C-->>P: 200 JSON success dan data
  P-->>D: tampilkan ringkasan
```

### 2.3.17 UC-17 Jalankan tes unit dan integrasi

Contoh tes integrasi `POST /api/chat`. Diagram ini menggambarkan alur pengujian, bukan alur aplikasi.

```mermaid
sequenceDiagram
  actor D as Penguji / Developer
  participant N as Vitest (npm test)
  participant SU as test-setup.js
  participant TF as chat.test.js
  participant ST as Supertest
  participant A as app.js (Express)
  participant DB as Topic.findAll (vi.spyOn)
  participant G as generateContent (vi.spyOn)

  D->>N: npm test
  N->>SU: set env test, API key palsu, rate limit longgar
  N->>TF: jalankan describe Integration POST /api/chat
  TF->>DB: mockResolvedValue(allTopics)
  TF->>G: mockResolvedValue(textResponse)
  TF->>ST: request(app).post('/api/chat').send(body)
  ST->>A: HTTP request tanpa membuka port
  A->>DB: query topik, dicatat oleh spy
  DB-->>A: data topik fixture
  A->>G: generateContent, dicatat oleh spy
  G-->>A: jawaban tiruan
  A-->>ST: status dan JSON
  ST-->>TF: res
  TF->>TF: expect status, res.body, isi systemInstruction
  TF->>G: periksa mock.calls (model, prompt)
  N-->>D: ringkasan lulus dan gagal, coverage
```

---

## 2.4 State Machine Diagram

Perubahan status sebuah objek akibat kejadian tertentu selama siklus hidupnya.

### 2.4.1 Antarmuka AI Tutor

Status halaman AI Tutor (`assistant.js`) dari validasi klien, pengiriman, sampai respons dan Uji Pemahamanku.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Diperiksa: klik Kirim
  Diperiksa --> Ditolak: kosong atau lebih dari 1000 karakter
  Diperiksa --> Memuat: validasi klien lolos
  Memuat --> Menampilkan: 200 OK
  Memuat --> Diblokir: 200 blocked (injection atau di luar cakupan)
  Memuat --> Ditolak: 400 Bad Request
  Memuat --> TidakDitemukan: 404 topik tidak ada
  Memuat --> Dibatasi: 429 Too Many Requests
  Memuat --> Galat: 5xx atau jaringan gagal
  Menampilkan --> Memuat: Jelaskan Lebih Sederhana atau Beri Contoh
  Menampilkan --> UjiPemahaman: Uji Pemahamanku
  state UjiPemahaman {
    [*] --> MenyusunSoal
    MenyusunSoal --> MenjawabSoal: 3 pertanyaan diterima
    MenyusunSoal --> GalatUji: gagal menyusun soal
    MenjawabSoal --> MenjawabSoal: Lanjut atau Kembali
    MenjawabSoal --> MengevaluasiJawaban: Kirim Jawaban
    MengevaluasiJawaban --> HasilUji: evaluasi berhasil
    MengevaluasiJawaban --> GalatUji: evaluasi gagal
    GalatUji --> MenyusunSoal: Coba Lagi (belum ada soal)
    GalatUji --> MengevaluasiJawaban: Kirim Ulang (jawaban tersimpan)
    HasilUji --> [*]
  }
  UjiPemahaman --> Menampilkan: tutup pop-up
  Ditolak --> Idle: perbaiki input
  Diblokir --> Idle: ubah pertanyaan
  TidakDitemukan --> Idle: pilih topik lain
  Dibatasi --> Idle: tunggu lalu coba lagi
  Galat --> Memuat: klik Coba Lagi
  Menampilkan --> Idle: ajukan pertanyaan baru
```

### 2.4.2 Sesi Admin

Status sesi admin lewat cookie `tutora_admin`: dibuat dan dihapus `adminController`, diperiksa `adminAuth`, dengan token dari `adminAuthService`.

```mermaid
stateDiagram-v2
  [*] --> TanpaSesi
  TanpaSesi --> HalamanLogin: buka halaman admin [requireAdmin]
  HalamanLogin --> HalamanLogin: kata sandi salah (401)
  HalamanLogin --> Dibatasi: lebih dari 5 percobaan per menit (429)
  Dibatasi --> HalamanLogin: 1 menit berlalu
  HalamanLogin --> SesiAktif: kata sandi benar / createSessionToken()
  SesiAktif --> SesiAktif: tambah, edit, atau hapus topik
  SesiAktif --> TanpaSesi: klik Keluar / clearCookie()
  SesiAktif --> Kedaluwarsa: 2 jam berlalu atau SESSION_SECRET diganti
  Kedaluwarsa --> HalamanLogin: buka halaman admin
  TanpaSesi --> [*]
```
