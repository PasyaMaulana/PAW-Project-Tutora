/**
 * Data topik contoh untuk pengujian (pengganti isi tabel "topics" di PostgreSQL).
 */
const topicWeb = {
  id: 1,
  nama: 'Pengembangan Aplikasi Web (Express.js & MVC)',
  kategori: 'Web Development',
  deskripsi: 'Bimbingan konsep arsitektur MVC dan routing Express.js.',
  icon: 'lucide:globe',
  levels: ['Pemula', 'Menengah', 'Lanjut'],
  updatedAt: new Date('2026-11-10T13:44:21.000Z'),
};

const topicOop = {
  id: 4,
  nama: 'Pemrograman Berorientasi Objek (OOP)',
  kategori: 'Software Engineering',
  deskripsi: 'Pahami 4 pilar OOP: Encapsulation, Inheritance, Polymorphism, dan Abstraction.',
  icon: 'lucide:code-2',
  levels: ['Pemula', 'Menengah', 'Lanjut'],
  updatedAt: new Date('2026-11-10T13:44:21.000Z'),
};

// Topik yang hanya mendukung sebagian level (untuk menguji F-01)
const topicPemulaSaja = {
  id: 7,
  nama: 'Pengenalan Git',
  kategori: 'Tools',
  deskripsi: 'Dasar version control dengan Git.',
  icon: 'lucide:git-branch',
  levels: ['Pemula'],
  updatedAt: new Date('2026-11-10T13:44:21.000Z'),
};

const allTopics = [topicWeb, topicOop, topicPemulaSaja];

const validTopicPayload = {
  nama: 'Topik Uji Otomatis',
  kategori: 'Testing',
  deskripsi: 'Deskripsi topik untuk pengujian otomatis.',
  icon: 'lucide:flask-conical',
  levels: ['Pemula', 'Menengah'],
};

/**
 * Membuat objek yang meniru instance model Sequelize (punya save, destroy, toJSON).
 */
function makeTopicInstance(data) {
  const instance = {
    ...data,
    save: async () => instance,
    destroy: async () => undefined,
    toJSON() {
      const { save, destroy, toJSON, ...plain } = instance;
      return plain;
    },
  };
  return instance;
}

module.exports = { topicWeb, topicOop, topicPemulaSaja, allTopics, validTopicPayload, makeTopicInstance };
