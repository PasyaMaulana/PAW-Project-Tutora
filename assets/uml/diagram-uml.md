# Diagram UML Tutora — Pembelajaran Adaptif Berbasis AI untuk Mahasiswa

Diagram ditulis dengan Mermaid dan dapat dirender langsung di GitHub, VS Code (ekstensi Mermaid), atau mermaid.live. Objek yang digambarkan adalah aplikasi Tutora di folder `backend/` dan `frontend/`.

## A. Structure diagram

### A1. Class diagram

Model Topic, struktur riwayat belajar di localStorage, route, controller, middleware, validator, dan service beserta hubungannya.

```mermaid
classDiagram
direction LR
class Topic {
  +int id
  +string nama
  +string kategori
  +string deskripsi
  +string icon
  +List~string~ levels
  +date createdAt
  +date updatedAt
  +getAll() List~Topic~
  +search(keyword) List~Topic~
  +getById(id) Topic
  +getCategories() List~string~
  +isNameTaken(nama, excludeId) boolean
  +createTopic(data) Topic
  +updateTopic(id, data) Topic
  +deleteTopic(id) Topic
}
class SesiBelajar {
  +string id
  +int topicId
  +string topicName
  +string level
  +date createdAt
  +date updatedAt
  +List~ItemRiwayat~ items
}
class ItemRiwayat {
  +string type
  +string mode
  +string question
  +string answer
  +int score
  +date at
}
class HistoryStore {
  +createSession(opts) SesiBelajar
  +addItem(session, item)
  +list() List~SesiBelajar~
  +deleteSession(id)
  +toConversation(session) List
}
class ApiRoutes {
  +router Router
}
class ChatRoutes {
  +router Router
}
class AdminRoutes {
  +router Router
}
class WebRoutes {
  +router Router
}
class ApiController {
  +status(req, res)
  +getAll(req, res)
  +getById(req, res)
  +create(req, res)
  +update(req, res)
  +delete(req, res)
}
class ChatController {
  +chat(req, res)
  +metrics(req, res)
  +page(req, res)
  +historyPage(req, res)
}
class TopicController {
  +index(req, res)
  +createForm(req, res)
  +store(req, res)
  +editForm(req, res)
  +update(req, res)
  +delete(req, res)
}
class AdminController {
  +loginPage(req, res)
  +login(req, res)
  +logout(req, res)
  +topicsPage(req, res)
}
class ValidateChatInput {
  +middleware(req, res, next)
  +validateHistory(history)
  +validateQuiz(quiz)
}
class TopicValidator {
  +validateTopic(body, options) Hasil
  +validateSearch(raw) Hasil
}
class PromptGuard {
  +isPromptInjection(text) boolean
  +isOutOfScopeRequest(text) boolean
  +sanitizeMessage(text) string
}
class AdminAuth {
  +isValidPassword(input) boolean
  +requireAdmin(req, res, next)
  +requireAdminApi(req, res, next)
  +startSession(req, res)
  +endSession(req, res)
}
class RateLimiter {
  +rateLimiter(options) Middleware
}
class GeminiService {
  +askTutor(input) HasilTutor
  +buildSystemInstruction(topics, topic, level) string
  +reviewReply(reply) Hasil
  +hasLongCodeBlock(text) boolean
}
class AIServiceError {
  +string message
  +int statusCode
}
class MetricsService {
  +record(entry)
  +getSummary() Ringkasan
}
class GeminiClient {
  +models.generateContent(params)
}
ApiRoutes --> ApiController : memanggil handler
ApiRoutes --> ChatRoutes : /api/chat
ApiRoutes --> AdminAuth : requireAdminApi
ChatRoutes --> RateLimiter : membatasi request
ChatRoutes --> ValidateChatInput : memvalidasi input
ChatRoutes --> ChatController : memanggil handler
AdminRoutes --> AdminAuth : requireAdmin
AdminRoutes --> AdminController : memanggil handler
AdminRoutes --> TopicController : CRUD form
WebRoutes --> TopicController : beranda
WebRoutes --> ChatController : halaman tutor
ValidateChatInput --> PromptGuard : cek injection
ApiController --> TopicValidator : memvalidasi topik
TopicController --> TopicValidator : memvalidasi topik
ApiController --> Topic : membaca dan menyimpan
TopicController --> Topic : membaca dan menyimpan
AdminController --> Topic : membaca katalog
ChatController --> GeminiService : askTutor
ChatController --> MetricsService : mencatat metrik
GeminiService --> Topic : context AI
GeminiService --> GeminiClient : generateContent
GeminiService ..> AIServiceError : melempar
HistoryStore "1" --> "0..*" SesiBelajar : menyimpan
SesiBelajar "1" *-- "0..*" ItemRiwayat : berisi
SesiBelajar ..> Topic : topicId
```

### A2. Component diagram

Browser, server Express, PostgreSQL, Google Gemini, dan lapisan pengujian.

```mermaid
flowchart LR
  subgraph BROWSER["Browser (klien)"]
    EJS["Halaman EJS: index, assistant, history, admin"]
    AS["js/assistant.js (Fetch API)"]
    ST["js/storage.js (localStorage)"]
    MD["js/markdown.js, quiz-card.js, history.js"]
  end
  subgraph SERVER["Server Node.js + Express 5"]
    APP["app.js (helmet, logger, loadAdmin, 404, error handler)"]
    RW["routes/web.js"]
    RAPI["routes/api.js"]
    RC["routes/chat.js"]
    RAD["routes/admin.js"]
    MW["middlewares: rateLimiter, validateChatInput, adminAuth"]
    CT["controllers: topic, api, chat, admin"]
    VAL["utils: topicValidator, promptGuard, format"]
    GS["services/geminiService.js"]
    MS["services/metricsService.js"]
    MOD["models/topicModel.js (Sequelize)"]
  end
  subgraph DATA["Basis data"]
    PG[("PostgreSQL: tabel topics")]
    LOG[/"logs: logger.md, chat-metrics.jsonl"/]
  end
  subgraph EXT["Layanan AI eksternal"]
    LLM["Google Gemini API (@google/genai)"]
  end
  subgraph TESTS["Pengujian (Vitest + Supertest)"]
    TST["tests: unit, integration"]
    FIX["fixtures: topics, gemini, admin"]
    SPY["vi.spyOn (Topic.findAll, generateContent)"]
  end
  EJS --> AS
  AS --> ST
  AS --> MD
  AS -- "POST /api/chat JSON" --> APP
  EJS -- "GET halaman, POST form admin" --> APP
  APP --> RW --> CT
  APP --> RAPI --> CT
  RAPI --> RC --> MW
  APP --> RAD --> MW
  MW --> CT
  CT --> VAL
  CT --> GS
  CT --> MS
  CT --> MOD
  GS --> MOD
  MOD --> PG
  MS --> LOG
  GS -- "HTTPS, API key dari .env" --> LLM
  TST -- "request(app) tanpa membuka port" --> APP
  TST --> FIX
  TST --> SPY
  SPY -. "menggantikan query dan panggilan Gemini" .-> MOD
  SPY -. "mock" .-> GS
```

### A3. Package diagram

Pembagian folder frontend dan backend serta ketergantungan antarmodul, termasuk tests.

```mermaid
flowchart TB
  subgraph PFE["frontend/"]
    P1["views/ (index, assistant, history, admin, topics, partials)"]
    P2["public/js/ (assistant, storage, history, markdown, quiz-card)"]
    P3["public/css/, src/styles.css (Tailwind)"]
  end
  subgraph PRT["backend/routes/"]
    P4["index.js, web.js, api.js, chat.js, admin.js"]
  end
  subgraph PMW["backend/middlewares/"]
    P5["adminAuth, rateLimiter, validateChatInput, logger, securityHeaders"]
  end
  subgraph PCT["backend/controllers/"]
    P6["topicController, apiController, chatController, adminController"]
  end
  subgraph PSV["backend/services/ dan utils/"]
    P7["geminiService, metricsService"]
    P8["topicValidator, promptGuard, format, seed"]
  end
  subgraph PMD["backend/models/ dan config/"]
    P9["topicModel.js"]
    P10["database.js, gemini.js, admin.js, index.js"]
  end
  subgraph PTS["backend/tests/"]
    P11["unit, integration, fixtures, setup"]
  end
  PFE -. "HTTP halaman dan /api" .-> PRT
  PRT --> PMW
  PRT --> PCT
  PMW --> PSV
  PCT --> PSV
  PCT --> PMD
  PSV --> PMD
  PTS --> PRT
  PTS --> PCT
  PTS --> PSV
  PTS --> PMD
```

### A4. Deployment diagram

Node tempat setiap bagian berjalan: browser, server Node.js, PostgreSQL, Gemini, dan lingkungan uji.

```mermaid
flowchart LR
  subgraph N1["Perangkat klien (laptop atau ponsel)"]
    BR["Browser menampilkan halaman EJS"]
    LS[("localStorage: tutora.history.v1")]
  end
  subgraph N2["Server pengembang (localhost)"]
    NODE["Node.js dengan Express 5, port 3000"]
    ENV[".env (DB, GEMINI_API_KEY, ADMIN_PASSWORD, tidak diunggah)"]
    LOGS[/"backend/logs (logger.md, chat-metrics.jsonl)"/]
  end
  subgraph N3["Server basis data"]
    DBMS[("PostgreSQL, port 5432")]
  end
  subgraph N4["Layanan AI eksternal"]
    LLM["Google Gemini API, HTTPS"]
  end
  subgraph N5["Lingkungan pengujian"]
    TEST["npm test (Vitest + Supertest)"]
  end
  BR -- "HTTP :3000 (HTML dan JSON)" --> NODE
  BR -. "menyimpan riwayat belajar" .-> LS
  NODE -- "TCP :5432 (Sequelize)" --> DBMS
  NODE -. "membaca" .-> ENV
  NODE -. "menulis" .-> LOGS
  NODE -- "HTTPS, model utama dan cadangan" --> LLM
  TEST -. "tes unit dan integrasi, DB dan Gemini di-mock" .-> NODE
```

## B. Behavior diagram

### B1. Use case diagram

Aktor mahasiswa, admin, penguji, dan Google Gemini beserta fungsi yang mereka gunakan.

```mermaid
flowchart LR
  MH(["Mahasiswa"])
  AD(["Admin"])
  PG(["Penguji / Developer"])
  L(["Google Gemini"])
  subgraph SYS["Sistem Tutora"]
    UC1(["Lihat dan cari katalog topik"])
    UC2(["Pilih topik dan tingkat pemahaman"])
    UC3(["Tanya AI Tutor"])
    UC4(["Jelaskan lebih sederhana"])
    UC5(["Beri contoh"])
    UC6(["Uji Pemahamanku (3 soal)"])
    UC7(["Lihat dan hapus riwayat belajar"])
    UC8(["Validasi input dan guardrail prompt"])
    UC9(["Login admin"])
    UC10(["Kelola topik (tambah, edit, hapus)"])
    UC11(["Lihat metrik AI Tutor"])
    UC12(["Jalankan tes unit dan integrasi"])
  end
  MH --> UC1
  MH --> UC2
  MH --> UC3
  MH --> UC4
  MH --> UC5
  MH --> UC6
  MH --> UC7
  AD --> UC9
  AD --> UC10
  AD --> UC11
  PG --> UC12
  UC3 -. "include" .-> UC8
  UC4 -. "include" .-> UC8
  UC5 -. "include" .-> UC8
  UC6 -. "include" .-> UC8
  UC10 -. "include" .-> UC9
  UC4 -. "extend" .-> UC3
  UC5 -. "extend" .-> UC3
  UC3 --> L
  UC6 --> L
```

### B2. Activity diagram

Alur POST /api/chat dari validasi klien sampai respons, termasuk cabang 400, 404, 429, blocked, dan 5xx.

```mermaid
flowchart TD
  S((Mulai)) --> V0{"Validasi klien: pertanyaan tidak kosong, maks 1000 karakter"}
  V0 -- "Tidak" --> Y["Tampilkan peringatan, tanpa request"]
  V0 -- "Ya" --> A["Kirim POST /api/chat"]
  A --> RL{"Melebihi batas rate limit?"}
  RL -- "Ya" --> R429["Kirim 429 dan Retry-After"]
  RL -- "Tidak" --> B{"Input valid di server? (mode, topicId, level, history)"}
  B -- "Tidak" --> C["Kirim 400 dan pesan error"]
  B -- "Ya" --> PI{"Prompt injection atau di luar cakupan?"}
  PI -- "Ya" --> BL["Kirim 200 dengan balasan penolakan (blocked), tanpa memanggil Gemini"]
  PI -- "Tidak" --> D["Topic.getAll() untuk context AI"]
  D --> E{"Topik ditemukan?"}
  E -- "Tidak" --> F["Kirim 404"]
  E -- "Ya" --> G["Susun system instruction dari katalog, topik, dan level"]
  G --> J["Panggil Gemini (model utama, lalu cadangan bila gagal)"]
  J -- "Gagal / timeout" --> K["Kirim 429 / 502 / 503 / 504 dengan pesan ramah"]
  J -- "Berhasil" --> RV{"Jawaban lolos review? (penanda luar konteks, kode terlalu panjang)"}
  RV -- "Tidak" --> BL
  RV -- "Ya" --> M["Catat metrik ke chat-metrics.jsonl"]
  M --> N["Kirim 200 dan jawaban"]
  N --> H["Browser menyimpan ke riwayat (localStorage)"]
  Y --> Z((Selesai))
  R429 --> Z
  C --> Z
  BL --> Z
  F --> Z
  K --> Z
  H --> Z
```

### B3. Sequence diagram (aplikasi)

Urutan pesan saat mahasiswa bertanya kepada AI Tutor.

```mermaid
sequenceDiagram
  actor U as Mahasiswa
  participant B as Browser (assistant.js)
  participant LS as localStorage (storage.js)
  participant R as routes/chat.js
  participant V as validateChatInput
  participant C as chatController
  participant S as geminiService
  participant D as PostgreSQL (Topic)
  participant G as Google Gemini
  participant M as metricsService
  U->>B: Pilih topik dan level, ketik pertanyaan, klik Kirim
  B->>LS: toConversation(session)
  LS-->>B: history percakapan
  B->>R: POST /api/chat (mode, message, topicId, level, history)
  R->>R: rateLimiter (cek kuota per IP)
  R->>V: validasi dan sanitasi input
  V-->>R: req.chat
  R->>C: chat(req, res)
  C->>S: askTutor(req.chat)
  S->>D: SELECT * FROM topics ORDER BY id
  D-->>S: daftar topik
  S->>S: buildSystemInstruction(topics, topik, level)
  S->>G: generateContent(contents, systemInstruction)
  G-->>S: teks jawaban
  S->>S: reviewReply(jawaban)
  S-->>C: mode, model, topic, reply
  C->>M: record(mode, success, statusCode, durationMs)
  C-->>B: 200 success, data (mode, topic, reply, level)
  B->>LS: addItem(session, item qa)
  B-->>U: Tampilkan jawaban dan tombol aksi lanjutan
```

### B4. Sequence diagram (pengujian)

Urutan saat penguji menjalankan npm test pada integration test POST /api/chat.

```mermaid
sequenceDiagram
  actor T as Penguji
  participant N as Vitest (npm test)
  participant SU as test-setup.js
  participant TF as chat.test.js
  participant ST as Supertest
  participant A as app.js (Express)
  participant DB as Topic.findAll (vi.spyOn)
  participant G as generateContent (vi.spyOn)
  T->>N: npm test
  N->>SU: set env test (API key palsu, rate limit longgar)
  N->>TF: jalankan describe Integration POST /api/chat
  TF->>DB: mockResolvedValue(allTopics)
  TF->>G: mockResolvedValue(textResponse)
  TF->>ST: request(app).post('/api/chat').send(body)
  ST->>A: HTTP request tanpa membuka port
  A->>DB: query topik (dicatat oleh spy)
  DB-->>A: data topik fixture
  A->>G: generateContent (dicatat oleh spy)
  G-->>A: jawaban tiruan
  A-->>ST: status dan JSON
  ST-->>TF: res
  TF->>TF: expect status, res.body, dan isi systemInstruction
  TF->>G: periksa mock.calls (model, prompt)
  N-->>T: ringkasan lulus dan gagal (dan coverage)
```

### B5. State diagram

Perpindahan status antarmuka AI Tutor dari validasi klien, pengiriman, sampai respons dan Uji Pemahamanku.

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
  UjiPemahaman --> HasilUji: kirim 3 jawaban, evaluasi berhasil
  UjiPemahaman --> Menampilkan: batal
  HasilUji --> Idle: tutup hasil uji
  Ditolak --> Idle: perbaiki input
  Diblokir --> Idle: ubah pertanyaan
  TidakDitemukan --> Idle: pilih topik lain
  Dibatasi --> Idle: tunggu lalu coba lagi
  Galat --> Memuat: klik Coba Lagi
  Menampilkan --> Idle: ajukan pertanyaan baru
```

## Catatan

- Nama kelas dan fungsi mengikuti kode di `backend/` dan `frontend/public/js/`.
- Use case, component, package, dan deployment memakai sintaks flowchart karena Mermaid tidak memiliki tipe khusus untuk keempatnya.
- `SesiBelajar` dan `ItemRiwayat` bukan tabel database: keduanya disimpan di localStorage browser (tanpa akun, sesuai PRD).
- Diagram B4 menggambarkan alur tes, bukan alur aplikasi.
