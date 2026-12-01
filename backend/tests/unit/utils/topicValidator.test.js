import { describe, it, expect } from 'vitest';
const { validateTopic, LIMITS } = require('../../../utils/topicValidator');
const { validTopicPayload } = require('../../fixtures/topics');

describe('utils/topicValidator', () => {
  it('menerima data topik yang valid', () => {
    const { errors, data } = validateTopic(validTopicPayload);
    expect(errors).toEqual([]);
    expect(data).toMatchObject({ nama: 'Topik Uji Otomatis', levels: ['Pemula', 'Menengah'] });
  });

  it('mengisi kategori & ikon default jika kosong', () => {
    const { errors, data } = validateTopic({ nama: 'A', deskripsi: 'B', levels: 'Pemula' });
    expect(errors).toEqual([]);
    expect(data.kategori).toBe('Umum');
    expect(data.icon).toBe('lucide:book-open');
  });

  it('menerima nama field alternatif (title/description/category)', () => {
    const { errors, data } = validateTopic({ title: 'Judul', description: 'Isi', category: 'Kat', levels: ['Lanjut'] });
    expect(errors).toEqual([]);
    expect(data).toMatchObject({ nama: 'Judul', deskripsi: 'Isi', kategori: 'Kat' });
  });

  it('menolak nama dan deskripsi kosong', () => {
    const { errors } = validateTopic({ nama: '  ', deskripsi: '', levels: ['Pemula'] });
    expect(errors).toContain('Nama topik wajib diisi');
    expect(errors).toContain('Deskripsi wajib diisi');
  });

  it('menolak tingkat pemahaman yang tidak dikenal', () => {
    const { errors } = validateTopic({ ...validTopicPayload, levels: ['Expert'] });
    expect(errors[0]).toContain('Tingkat pemahaman tidak dikenal: Expert');
  });

  it('mewajibkan minimal satu tingkat pemahaman', () => {
    const { errors } = validateTopic({ ...validTopicPayload, levels: [] });
    expect(errors).toContain('Pilih minimal satu tingkat pemahaman');
  });

  it('mengurutkan level dan membuang duplikat', () => {
    const { data } = validateTopic({ ...validTopicPayload, levels: ['Lanjut', 'Pemula', 'Lanjut'] });
    expect(data.levels).toEqual(['Pemula', 'Lanjut']);
  });

  it('menolak format ikon yang tidak valid', () => {
    const { errors } = validateTopic({ ...validTopicPayload, icon: '<script>' });
    expect(errors[0]).toContain('Format ikon tidak valid');
  });

  it('menolak teks yang melebihi batas panjang', () => {
    const { errors } = validateTopic({
      ...validTopicPayload,
      nama: 'a'.repeat(LIMITS.nama + 1),
      deskripsi: 'b'.repeat(LIMITS.deskripsi + 1),
      kategori: 'c'.repeat(LIMITS.kategori + 1),
    });
    expect(errors).toHaveLength(3);
  });

  it('mode partial (PUT) hanya memvalidasi field yang dikirim', () => {
    const { errors, data } = validateTopic({ deskripsi: 'Hanya deskripsi baru' }, { partial: true });
    expect(errors).toEqual([]);
    expect(data).toEqual({ deskripsi: 'Hanya deskripsi baru' });
  });

  it('mode partial tetap menolak field wajib yang dikosongkan', () => {
    const { errors } = validateTopic({ nama: '' }, { partial: true });
    expect(errors).toContain('Nama topik wajib diisi');
  });
});
