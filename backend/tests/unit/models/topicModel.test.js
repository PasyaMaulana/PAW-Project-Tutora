import { describe, it, expect, vi } from 'vitest';
const Topic = require('../../../models/topicModel');
const { topicOop, validTopicPayload, makeTopicInstance } = require('../../fixtures/topics');

/**
 * Method bawaan Sequelize (findAll, findByPk, count, create) di-mock,
 * sehingga logika model diuji tanpa koneksi PostgreSQL.
 */
describe('models/topicModel', () => {
  it('getAll mengambil semua topik berurutan berdasarkan id', async () => {
    const findAll = vi.spyOn(Topic, 'findAll').mockResolvedValue([topicOop]);
    expect(await Topic.getAll()).toEqual([topicOop]);
    expect(findAll).toHaveBeenCalledWith({ order: [['id', 'ASC']] });
  });

  it('getById mengembalikan null untuk id tidak valid tanpa query database', async () => {
    const findByPk = vi.spyOn(Topic, 'findByPk');
    expect(await Topic.getById('abc')).toBeNull();
    expect(findByPk).not.toHaveBeenCalled();
  });

  it('getById mencari topik berdasarkan primary key', async () => {
    const findByPk = vi.spyOn(Topic, 'findByPk').mockResolvedValue(topicOop);
    expect(await Topic.getById('4')).toEqual(topicOop);
    expect(findByPk).toHaveBeenCalledWith(4);
  });

  it('isNameTaken mendeteksi nama kembar dan mengabaikan topik yang sedang diedit', async () => {
    const count = vi.spyOn(Topic, 'count').mockResolvedValue(1);
    expect(await Topic.isNameTaken('OOP')).toBe(true);

    count.mockResolvedValue(0);
    expect(await Topic.isNameTaken('OOP', 4)).toBe(false);
    expect(count.mock.calls[1][0].where).toHaveProperty('id');
  });

  it('getCategories menggabungkan kategori bawaan & database tanpa duplikat, terurut', async () => {
    vi.spyOn(Topic, 'findAll').mockResolvedValue([{ kategori: 'Game Development' }, { kategori: 'database' }, { kategori: null }]);
    const kategori = await Topic.getCategories();
    expect(kategori).toContain('Game Development');
    expect(kategori.filter((k) => k.toLowerCase() === 'database')).toHaveLength(1);
    expect(kategori).toEqual([...kategori].sort((a, b) => a.localeCompare(b, 'id')));
  });

  it('createTopic menyimpan topik dengan ikon & level default', async () => {
    const create = vi.spyOn(Topic, 'create').mockResolvedValue({ id: 10 });
    await Topic.createTopic({ nama: 'A', kategori: 'B', deskripsi: 'C' });
    expect(create).toHaveBeenCalledWith({
      nama: 'A', kategori: 'B', deskripsi: 'C', icon: 'lucide:book-open', levels: ['Pemula', 'Menengah', 'Lanjut'],
    });
  });

  it('updateTopic hanya mengubah field yang dikirim lalu menyimpan', async () => {
    const instance = makeTopicInstance({ ...topicOop });
    const save = vi.spyOn(instance, 'save');
    vi.spyOn(Topic, 'findByPk').mockResolvedValue(instance);

    const hasil = await Topic.updateTopic(4, { deskripsi: 'Baru' });

    expect(hasil.deskripsi).toBe('Baru');
    expect(hasil.nama).toBe(topicOop.nama);
    expect(save).toHaveBeenCalled();
  });

  it('updateTopic mengganti semua field bila dikirim lengkap', async () => {
    const instance = makeTopicInstance({ ...topicOop });
    vi.spyOn(Topic, 'findByPk').mockResolvedValue(instance);
    const hasil = await Topic.updateTopic(4, validTopicPayload);
    expect(hasil).toMatchObject(validTopicPayload);
  });

  it('updateTopic & deleteTopic mengembalikan null jika topik tidak ada', async () => {
    vi.spyOn(Topic, 'findByPk').mockResolvedValue(null);
    expect(await Topic.updateTopic(99, { nama: 'x' })).toBeNull();
    expect(await Topic.deleteTopic(99)).toBeNull();
  });

  it('deleteTopic menghapus topik dan mengembalikan datanya', async () => {
    const instance = makeTopicInstance({ ...topicOop });
    const destroy = vi.spyOn(instance, 'destroy');
    vi.spyOn(Topic, 'findByPk').mockResolvedValue(instance);
    expect((await Topic.deleteTopic(4)).nama).toBe(topicOop.nama);
    expect(destroy).toHaveBeenCalled();
  });

  it('menyediakan data awal untuk seeder', () => {
    expect(Topic.dataAwal.length).toBeGreaterThanOrEqual(6);
  });
});
