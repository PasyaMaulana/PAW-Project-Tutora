# Structure Diagram Tutora

Pemodelan struktur aplikasi **Tutora — Pembelajaran Adaptif Berbasis AI untuk Mahasiswa**. Diagram disusun dari rancangan logis kode program menuju arsitektur perangkat keras fisik:

| No | Diagram | Pertanyaan yang dijawab |
|---|---|---|
| 1.1 | [Class Diagram](#11-class-diagram) | Kelas apa saja yang ada di kode, beserta atribut, metode, dan relasinya? |
| 1.2 | [Object Diagram](#12-object-diagram) | Seperti apa isi objek dari kelas tersebut pada satu waktu tertentu? |
| 1.3 | [Component Diagram](#13-component-diagram) | Kelas-kelas itu dikelompokkan ke modul perangkat lunak apa saja? |
| 1.4 | [Deployment Diagram](#14-deployment-diagram) | Modul itu dijalankan di perangkat keras atau node apa saja? |
| 1.5 | [Package Diagram](#15-package-diagram) | Bagaimana folder kode diatur dan saling bergantung? |

Pemodelan perilaku (use case, activity, sequence, state machine) ada di [behavior-diagram.md](../behavioral/behavior-diagram.md).

## Notasi panah

Semua relasi memakai notasi UML berikut. Kolom kanan menunjukkan sintaks Mermaid yang dipakai.

| Relasi | Bentuk | Arti di diagram ini | Mermaid |
|---|---|---|---|
| Association | garis tegas tanpa panah | dua objek saling terhubung (dipakai di Object Diagram dan Deployment Diagram) | `--` / `---` |
| Navigable association | garis tegas, panah terbuka | kelas menyimpan referensi ke kelas lain dan bisa menavigasinya | `-->` |
| Inheritance | garis tegas, segitiga kosong | kelas turunan (`extends`) | `<\|--` |
| Realization | garis putus-putus, segitiga kosong | kelas mengimplementasikan interface | `..\|>` |
| Dependency | garis putus-putus, panah terbuka | kelas/komponen **memakai** yang lain (memanggil fungsi, melempar error) | `..>` / `-.->` |
| Aggregation | garis tegas, belah ketupat kosong | "memiliki", bagian tetap bisa berdiri sendiri | `o--` |
| Composition | garis tegas, belah ketupat penuh | "terdiri dari", bagian ikut hilang bila induknya dihapus | `*--` |

---

## 1.1 Class Diagram

Cetak biru struktur statis Tutora: model data, route, controller, middleware, validator, service, serta kelas di browser yang mengelola riwayat belajar.

```mermaid
classDiagram
direction LR

class Model {
  <<Sequelize>>
  +findAll(options)
  +findByPk(id)
  +create(data)
  +count(options)
}
class Error {
  <<JavaScript>>
  +string message
}

class Topic {
  +int id
  +string nama
  +string kategori
  +string deskripsi
  +string icon
  +List~string~ levels
  +date createdAt
  +date updatedAt
  +getAll()$ List~Topic~
  +search(keyword)$ List~Topic~
  +getById(id)$ Topic
  +getCategories()$ List~string~
  +isNameTaken(nama, excludeId)$ boolean
  +createTopic(data)$ Topic
  +updateTopic(id, data)$ Topic
  +deleteTopic(id)$ Topic
}

class WebRoutes {
  +GET /
  +GET /health
  +GET /ready
  +GET /assistant
  +GET /riwayat
}
class ApiRoutes {
  +GET /api/status
  +GET /api/metrics
  +GET|POST /api/topics
  +GET|PUT|DELETE /api/topics/:id
}
class ChatRoutes {
  +POST /api/chat
  +GET /api/chat/metrics
}
class AdminRoutes {
  +GET|POST /admin/login
  +POST /admin/logout
  +GET /admin/topics
  +POST /admin/topics/...
}

class TopicController {
  +index(req, res)
  +createForm(req, res)
  +store(req, res)
  +editForm(req, res)
  +update(req, res)
  +delete(req, res)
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
class MonitoringController {
  +health(req, res)
  +ready(req, res)
  +metrics(req, res)
}
class AdminController {
  +loginPage(req, res)
  +login(req, res)
  +loginLimited(req, res, retryAfter)
  +logout(req, res)
  +topicsPage(req, res)
}

class AdminAuth {
  <<middleware>>
  +loadAdmin(req, res, next)
  +requireAdmin(req, res, next)
  +requireAdminApi(req, res, next)
}
class AdminAuthService {
  <<service>>
  +isValidPassword(input) boolean
  +createSessionToken() string
  +isValidSessionToken(token) boolean
}
class RequestMetricsService {
  <<service>>
  +record(status, durationMs)
  +getSummary() object
}
class RateLimiter {
  <<middleware>>
  +rateLimiter(options) Middleware
}
class ValidateChatInput {
  <<middleware>>
  +validate(req, res, next)
  +validateHistory(history)
  +validateQuiz(quiz)
}
class TopicValidator {
  <<utility>>
  +validateTopic(body, options) Hasil
  +validateSearch(raw) Hasil
}
class PromptGuard {
  <<utility>>
  +isPromptInjection(text) boolean
  +isOutOfScopeRequest(text) boolean
  +sanitizeMessage(text) string
}

class GeminiService {
  <<service>>
  +askTutor(input) HasilTutor
  +buildSystemInstruction(topics, topic, level) string
  +reviewReply(reply) Hasil
  +extractUsage(response) Usage
}
class AIServiceError {
  +string message
  +int statusCode
}
class MetricsService {
  <<service>>
  +record(entry)
  +getSummary() Ringkasan
}
class GeminiClient {
  <<@google/genai>>
  +models.generateContent(params)
}

class AssistantUI {
  <<browser: assistant.js>>
  +ask(text)
  +runAction(mode)
  +startQuiz()
  +submitQuizAnswers()
  -callApi(payload)
}
class HistoryPage {
  <<browser: history.js>>
  +render()
}
class HistoryStore {
  <<browser: storage.js>>
  +createSession(opts) SesiBelajar
  +addItem(session, item)
  +list() List~SesiBelajar~
  +deleteSession(id)
  +clearAll()
  +toConversation(session) List
}
class SesiBelajar {
  +string id
  +int topicId
  +string topicName
  +string level
  +date createdAt
  +date updatedAt
}
class ItemRiwayat {
  +string type
  +string mode
  +string question
  +string answer
  +string level
  +int score
  +int total
  +date at
}

Model <|-- Topic
Error <|-- AIServiceError

WebRoutes ..> TopicController : memanggil
WebRoutes ..> ChatController : memanggil
ApiRoutes ..> ApiController : memanggil
ApiRoutes ..> AdminAuth : requireAdminApi
ApiRoutes ..> ChatRoutes : /api/chat
ChatRoutes ..> RateLimiter : membatasi
ChatRoutes ..> ValidateChatInput : memvalidasi
ChatRoutes ..> ChatController : memanggil
AdminRoutes ..> RateLimiter : batas login
AdminRoutes ..> AdminAuth : requireAdmin
AdminRoutes ..> AdminController : memanggil
AdminRoutes ..> TopicController : memanggil

ValidateChatInput ..> PromptGuard : cek injection
TopicController ..> TopicValidator : validasi
ApiController ..> TopicValidator : validasi
AdminController ..> AdminAuthService : cek kata sandi, buat token
AdminAuth ..> AdminAuthService : cek token & kata sandi
WebRoutes ..> MonitoringController : memanggil
ApiRoutes ..> MonitoringController : memanggil
MonitoringController ..> RequestMetricsService : getSummary

TopicController ..> Topic : query
ApiController ..> Topic : query
AdminController ..> Topic : query
ChatController ..> Topic : query
ChatController ..> GeminiService : askTutor
ChatController ..> MetricsService : record
ChatController ..> AIServiceError : cek status

GeminiService ..> Topic : context AI
GeminiService --> GeminiClient : ai
GeminiService ..> AIServiceError : melempar

AssistantUI ..> ChatRoutes : POST /api/chat
AssistantUI --> HistoryStore : store
HistoryPage --> HistoryStore : store
HistoryStore "1" o-- "0..*" SesiBelajar : menyimpan
SesiBelajar "1" *-- "0..*" ItemRiwayat : items
SesiBelajar "0..*" --> "0..1" Topic : topicId
```

**Alasan pemilihan panah:**

- **Inheritance**: `Topic` dibuat dengan `sequelize.define()` sehingga mewarisi `Model` Sequelize, dan `AIServiceError` ditulis `class AIServiceError extends Error`.
- **Dependency**: route, controller, middleware, dan service saling *memakai* lewat `require()` dan pemanggilan fungsi, tanpa menyimpan objek lain sebagai atribut. Karena itu relasinya garis putus-putus.
- **Navigable association**: `GeminiService` menyimpan klien `ai` dari `@google/genai`, sedangkan `AssistantUI` dan `HistoryPage` menyimpan referensi `store`. Sesi belajar menunjuk ke satu topik lewat `topicId` (boleh kosong untuk "Semua Topik").
- **Aggregation**: `HistoryStore` mengelola banyak sesi, tetapi objek sesi dibuat lebih dulu oleh `createSession()` dan baru disimpan saat ada item pertama, jadi sesi bisa ada tanpa store.
- **Composition**: `ItemRiwayat` hanya ada di dalam `items` milik satu sesi. Menghapus sesi (`deleteSession`) ikut menghapus semua item-nya.
- **Realization tidak dipakai**: JavaScript tidak memiliki `interface`, dan kode Tutora tidak mendefinisikan kontrak yang diimplementasikan kelas lain.
- `SesiBelajar` dan `ItemRiwayat` tidak disimpan di database. Keduanya disimpan di localStorage browser (tanpa akun, sesuai PRD).

---

## 1.2 Object Diagram

Potret isi objek pada satu waktu: seorang mahasiswa sudah belajar topik *Pengembangan Aplikasi Web* tingkat Pemula, bertanya satu kali, meminta penjelasan lebih sederhana, lalu mengerjakan Uji Pemahamanku. Satu sesi lain untuk topik basis data juga tersimpan di browser yang sama. Setiap objek adalah instans dari kelas di Class Diagram (format `namaObjek : Kelas`), dan setiap garis adalah *link* (instans dari relasi).

```mermaid
classDiagram
direction LR

class t1["t1 : Topic"] {
  id = 1
  nama = "Pengembangan Aplikasi Web - Express.js & MVC"
  kategori = "Web Development"
  levels = [Pemula, Menengah, Lanjut]
}
class t3["t3 : Topic"] {
  id = 3
  nama = "Perancangan Basis Data Relasional & PostgreSQL"
  kategori = "Database"
  levels = [Pemula, Menengah, Lanjut]
}
class store["store : HistoryStore"] {
  key = "tutora.history.v1"
}
class s1["s1 : SesiBelajar"] {
  id = "3f2a9c1e-..."
  topicId = 1
  topicName = "Pengembangan Aplikasi Web - Express.js & MVC"
  level = "Pemula"
}
class s2["s2 : SesiBelajar"] {
  id = "8b7d4e20-..."
  topicId = 3
  topicName = "Perancangan Basis Data Relasional & PostgreSQL"
  level = "Menengah"
}
class i1["i1 : ItemRiwayat"] {
  type = "qa"
  mode = "ask"
  question = "Apa itu middleware di Express?"
  level = "Pemula"
}
class i2["i2 : ItemRiwayat"] {
  type = "qa"
  mode = "simplify"
  question = "Jelaskan lebih sederhana"
  level = "Pemula"
}
class i3["i3 : ItemRiwayat"] {
  type = "quiz"
  score = 2
  total = 3
  level = "Pemula"
}
class i4["i4 : ItemRiwayat"] {
  type = "qa"
  mode = "ask"
  question = "Apa itu normalisasi 3NF?"
  level = "Menengah"
}
class ui["ui : AssistantUI"] {
  topik = t1
  level = "Pemula"
}

ui -- store
ui -- s1
store -- s1
store -- s2
s1 -- i1
s1 -- i2
s1 -- i3
s2 -- i4
s1 -- t1
s2 -- t3
```

**Cara membaca:**

- `ui` (halaman AI Tutor) sedang membuka sesi `s1` untuk topik `t1` dan memakai `store` untuk menyimpan riwayat.
- `store` berisi dua sesi (`s1`, `s2`). Ini sesuai multiplisitas `1 o-- 0..*` di Class Diagram.
- `s1` berisi tiga item: tanya jawab biasa (`ask`), aksi lanjutan (`simplify`), dan hasil uji (`quiz`, skor 2 dari 3). Ini sesuai komposisi `SesiBelajar *-- ItemRiwayat`.
- `s1.topicId = 1` menunjuk ke `t1`, dan `s2.topicId = 3` menunjuk ke `t3`.
- Garis di Object Diagram berupa *link* tanpa panah atau belah ketupat, karena jenis relasinya sudah dijelaskan di Class Diagram.

---

## 1.3 Component Diagram

Kelas-kelas di atas dikelompokkan menjadi modul perangkat lunak yang terpisah: antarmuka di browser, API dan logika di server, basis data, layanan AI, dan lapisan pengujian. Panah putus-putus berarti komponen sumber **bergantung pada** (memakai antarmuka) komponen tujuan.

```mermaid
flowchart LR
  subgraph UI["«component» Frontend (browser)"]
    VIEWS["«component»<br/>Halaman EJS<br/>index, assistant, history, admin"]
    ASSIST["«component»<br/>AI Tutor UI<br/>assistant.js, quiz-card.js, markdown.js"]
    HIST["«component»<br/>Riwayat UI<br/>history.js"]
    STORE["«component»<br/>History Store<br/>storage.js"]
  end

  subgraph API["«component» Backend Express 5"]
    ROUTER["«component»<br/>Router<br/>web, api, chat, admin"]
    MW["«component»<br/>Middleware<br/>securityHeaders, requestId, logger, rateLimiter,<br/>validateChatInput, adminAuth"]
    CTRL["«component»<br/>Controller<br/>topic, api, chat, admin, monitoring"]
    VAL["«component»<br/>Validator<br/>topicValidator, promptGuard"]
    AISVC["«component»<br/>AI Service<br/>geminiService"]
    MET["«component»<br/>Metrics Service<br/>metricsService, requestMetricsService"]
    ORM["«component»<br/>Model Topic<br/>Sequelize"]
  end

  DB[("«component»<br/>PostgreSQL<br/>tabel topics")]
  LOG[/"«artifact»<br/>logs: logger.md,<br/>chat-metrics.jsonl"/]
  LLM["«component»<br/>Google Gemini API"]

  subgraph TEST["«component» Pengujian"]
    VT["«component»<br/>Vitest + Supertest<br/>unit, integration, fixtures"]
  end

  ASSIST -. "HTTP: POST /api/chat (JSON)" .-> ROUTER
  VIEWS -. "HTTP: GET halaman, POST form admin" .-> ROUTER
  ASSIST -.-> STORE
  HIST -.-> STORE
  ROUTER -.-> MW
  ROUTER -.-> CTRL
  MW -.-> VAL
  CTRL -.-> VAL
  CTRL -.-> AISVC
  CTRL -.-> MET
  CTRL -.-> ORM
  AISVC -.-> ORM
  AISVC -. "HTTPS: generateContent" .-> LLM
  ORM -. "SQL (Sequelize)" .-> DB
  MET -. "tulis file" .-> LOG
  MW -. "tulis file" .-> LOG
  VT -. "request(app) tanpa port" .-> ROUTER
  VT -. "vi.spyOn (mock)" .-> ORM
  VT -. "vi.spyOn (mock)" .-> AISVC
```

**Antarmuka antarkomponen:**

| Komponen pemakai | Komponen penyedia | Antarmuka |
|---|---|---|
| AI Tutor UI | Router | REST `POST /api/chat`, JSON `{ success, data, meta }` |
| Halaman EJS | Router | HTTP `GET` halaman, `POST` form login dan kelola topik |
| AI Tutor UI, Riwayat UI | History Store | fungsi JavaScript `createSession`, `addItem`, `list`, `deleteSession`, `clearAll` |
| AI Service | Google Gemini API | `models.generateContent()` lewat HTTPS |
| Model Topic | PostgreSQL | query SQL berparameter melalui Sequelize |
| Pengujian | Router, Model, AI Service | Supertest `request(app)`, `vi.spyOn` untuk `Topic.findAll` dan `generateContent` |

---

## 1.4 Deployment Diagram

Penempatan komponen ke perangkat keras dan lingkungan eksekusi. Garis tegas antar-node adalah **jalur komunikasi** (association) beserta protokolnya. Panah putus-putus adalah dependency dari artefak ke artefak lain di node yang sama.

```mermaid
flowchart LR
  subgraph N1["«device» Perangkat klien (laptop/ponsel)"]
    subgraph N1E["«execution environment» Web browser"]
      A1["«artifact»<br/>Halaman HTML hasil render EJS"]
      A2["«artifact»<br/>public/js/*.js, css/tailwind.css"]
      A3[("«artifact»<br/>localStorage<br/>tutora.history.v1")]
    end
  end

  subgraph N2["«device» Server aplikasi (localhost)"]
    subgraph N2E["«execution environment» Node.js 24"]
      A4["«artifact»<br/>backend/app.js<br/>Express 5, port 3000"]
      A5["«artifact»<br/>.env<br/>DB, GEMINI_API_KEY,<br/>ADMIN_PASSWORD, SESSION_SECRET"]
      A6[/"«artifact»<br/>backend/logs/"/]
    end
  end

  subgraph N3["«device» Server basis data"]
    subgraph N3E["«execution environment» PostgreSQL"]
      A7[("«artifact»<br/>database tutora_db<br/>tabel topics")]
    end
  end

  subgraph N4["«device» Cloud Google"]
    A8["«execution environment»<br/>Gemini API<br/>model utama + cadangan"]
  end

  subgraph N5["«device» Komputer pengembang"]
    A9["«execution environment»<br/>npm test<br/>Vitest + Supertest"]
  end

  N1 ---|"HTTP :3000 (HTML, JSON)"| N2
  N2 ---|"TCP :5432 (Sequelize)"| N3
  N2 ---|"HTTPS :443"| N4
  N5 ---|"in-process, tanpa jaringan"| N2

  A2 -. "baca/tulis" .-> A3
  A4 -. "membaca" .-> A5
  A4 -. "menulis" .-> A6
```

**Keterangan node:**

- **Perangkat klien**: browser menerima halaman HTML dan file statis dari server. Riwayat belajar disimpan di localStorage browser, tidak dikirim ke server.
- **Server aplikasi**: Node.js menjalankan Express di port 3000. Rahasia (API key, kata sandi admin, kunci sesi) dibaca dari `.env` dan tidak diunggah ke repository.
- **Server basis data**: PostgreSQL di port 5432 menyimpan tabel `topics`. Pada pengembangan lokal node ini berada di mesin yang sama dengan server aplikasi.
- **Cloud Google**: Gemini API dipanggil lewat HTTPS. Bila model utama gagal, server mencoba model cadangan.
- **Komputer pengembang**: `npm test` menjalankan aplikasi di proses yang sama (Supertest), sedangkan database dan Gemini diganti mock, sehingga tidak ada koneksi jaringan.

---

## 1.5 Package Diagram

Pengelompokan folder kode dan ketergantungannya. Semua relasi adalah dependency (garis putus-putus) dengan stereotip `«use»` atau `«import»`.

```mermaid
flowchart TB
  subgraph FE["frontend"]
    FE1["views<br/>(index, assistant, history, admin, topics, partials)"]
    FE2["public/js<br/>(assistant, storage, history, markdown, quiz-card, modal)"]
    FE3["public/css, src/styles.css<br/>(Tailwind)"]
  end
  subgraph BE["backend"]
    RT["routes"]
    MWP["middlewares"]
    CT["controllers"]
    SV["services"]
    UT["utils"]
    MD["models"]
    CF["config"]
    TS["tests"]
  end

  FE2 -. "«use» HTTP /api" .-> RT
  RT -. "«import»" .-> MWP
  RT -. "«import»" .-> CT
  MWP -. "«import»" .-> UT
  MWP -. "«import»" .-> CF
  MWP -. "«import»" .-> SV
  CT -. "«import»" .-> SV
  CT -. "«import»" .-> UT
  CT -. "«import»" .-> MD
  CT -. "«use» render" .-> FE1
  SV -. "«import»" .-> MD
  SV -. "«import»" .-> CF
  SV -. "«import»" .-> UT
  UT -. "«import»" .-> CF
  MD -. "«import»" .-> CF
  TS -. "«import»" .-> RT
  TS -. "«import»" .-> CT
  TS -. "«import»" .-> SV
  TS -. "«import»" .-> MD
```

Arah ketergantungan selalu dari lapisan atas ke lapisan bawah (`routes` → `controllers` → `services` → `models` → `config`). Tidak ada ketergantungan melingkar.
