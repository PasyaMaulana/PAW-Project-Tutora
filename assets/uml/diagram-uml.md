# Diagram UML Tutora — Pembelajaran Adaptif Berbasis AI untuk Mahasiswa

Diagram ditulis dengan Mermaid (sumber di folder `behavior/` dan `structure/`) lalu dirender menjadi gambar di folder `img/`, masing-masing dalam versi terang dan gelap. GitHub otomatis menampilkan versi yang sesuai dengan tema yang dipakai. Objek yang digambarkan adalah aplikasi Tutora di folder `backend/` dan `frontend/`.

## A. Structure diagram

### A1. Class diagram

Model Topic, struktur riwayat belajar di localStorage, route, controller, middleware, validator, dan service beserta hubungannya.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/class-diagram-dark.png">
  <img alt="class-diagram" src="img/class-diagram-light.png">
</picture>

Sumber Mermaid: [`structure/class-diagram.mmd`](structure/class-diagram.mmd)

### A2. Component diagram

Browser, server Express, PostgreSQL, Google Gemini, dan lapisan pengujian.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/component-diagram-dark.png">
  <img alt="component-diagram" src="img/component-diagram-light.png">
</picture>

Sumber Mermaid: [`structure/component-diagram.mmd`](structure/component-diagram.mmd)

### A3. Package diagram

Pembagian folder frontend dan backend serta ketergantungan antarmodul, termasuk tests.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/package-diagram-dark.png">
  <img alt="package-diagram" src="img/package-diagram-light.png">
</picture>

Sumber Mermaid: [`structure/package-diagram.mmd`](structure/package-diagram.mmd)

### A4. Deployment diagram

Node tempat setiap bagian berjalan: browser, server Node.js, PostgreSQL, Gemini, dan lingkungan uji.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/deployment-diagram-dark.png">
  <img alt="deployment-diagram" src="img/deployment-diagram-light.png">
</picture>

Sumber Mermaid: [`structure/deployment-diagram.mmd`](structure/deployment-diagram.mmd)

## B. Behavior diagram

### B1. Use case diagram

Aktor mahasiswa, admin, penguji, dan Google Gemini beserta fungsi yang mereka gunakan.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/use-case-diagram-dark.png">
  <img alt="use-case-diagram" src="img/use-case-diagram-light.png">
</picture>

Sumber Mermaid: [`behavior/use-case-diagram.mmd`](behavior/use-case-diagram.mmd)

### B2. Activity diagram

Alur POST /api/chat dari validasi klien sampai respons, termasuk cabang 400, 404, 429, blocked, dan 5xx.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/activity-diagram-dark.png">
  <img alt="activity-diagram" src="img/activity-diagram-light.png">
</picture>

Sumber Mermaid: [`behavior/activity-diagram.mmd`](behavior/activity-diagram.mmd)

### B3. Sequence diagram (aplikasi)

Urutan pesan saat mahasiswa bertanya kepada AI Tutor.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/sequence-diagram-dark.png">
  <img alt="sequence-diagram" src="img/sequence-diagram-light.png">
</picture>

Sumber Mermaid: [`behavior/sequence-diagram.mmd`](behavior/sequence-diagram.mmd)

### B4. Sequence diagram (pengujian)

Urutan saat penguji menjalankan npm test pada integration test POST /api/chat.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/sequence-pengujian-dark.png">
  <img alt="sequence-pengujian" src="img/sequence-pengujian-light.png">
</picture>

Sumber Mermaid: [`behavior/sequence-pengujian.mmd`](behavior/sequence-pengujian.mmd)

### B5. State diagram

Perpindahan status antarmuka AI Tutor dari validasi klien, pengiriman, sampai respons dan Uji Pemahamanku.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/state-diagram-dark.png">
  <img alt="state-diagram" src="img/state-diagram-light.png">
</picture>

Sumber Mermaid: [`behavior/state-diagram.mmd`](behavior/state-diagram.mmd)

## Catatan

- Nama kelas dan fungsi mengikuti kode di `backend/` dan `frontend/public/js/`.
- Use case, component, package, dan deployment memakai sintaks flowchart karena Mermaid tidak memiliki tipe khusus untuk keempatnya.
- `SesiBelajar` dan `ItemRiwayat` bukan tabel database: keduanya disimpan di localStorage browser (tanpa akun, sesuai PRD).
- Diagram B4 menggambarkan alur tes, bukan alur aplikasi.
- Setelah mengubah file `.mmd`, render ulang kedua versi gambarnya dari folder `assets/uml`, misalnya:
  - Terang: `npx @mermaid-js/mermaid-cli -i behavior/state-diagram.mmd -o img/state-diagram-light.png -b white -t default -s 2`
  - Gelap: `npx @mermaid-js/mermaid-cli -i behavior/state-diagram.mmd -o img/state-diagram-dark.png -b "#0d1117" -t dark -s 2`
