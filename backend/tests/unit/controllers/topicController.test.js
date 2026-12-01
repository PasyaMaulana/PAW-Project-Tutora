import { describe, it, expect, vi, beforeEach } from 'vitest';
const Topic = require('../../../models/topicModel');
const topicController = require('../../../controllers/topicController');
const { allTopics, topicOop, validTopicPayload, makeTopicInstance } = require('../../fixtures/topics');

function makeRes() {
  return { render: vi.fn(), redirect: vi.fn() };
}

beforeEach(() => {
  vi.spyOn(Topic, 'getCategories').mockResolvedValue(['Database', 'Web Development']);
});

describe('controllers/topicController', () => {
  describe('index (beranda publik)', () => {
    it('merender katalog topik', async () => {
      vi.spyOn(Topic, 'getAll').mockResolvedValue(allTopics);
      const res = makeRes();
      await topicController.index({ query: { success: 'ok' } }, res);
      expect(res.render).toHaveBeenCalledWith('index', expect.objectContaining({ topics: allTopics, dbError: null, success: 'ok' }));
    });

    it('menampilkan pesan ramah jika database gagal', async () => {
      vi.spyOn(Topic, 'getAll').mockRejectedValue(new Error('down'));
      const res = makeRes();
      await topicController.index({ query: {} }, res);
      expect(res.render.mock.calls[0][1]).toMatchObject({ topics: [], dbError: expect.stringContaining('muat ulang') });
    });
  });

  describe('createForm & store (CREATE)', () => {
    it('merender form dengan daftar kategori', async () => {
      const res = makeRes();
      await topicController.createForm({}, res);
      expect(res.render).toHaveBeenCalledWith('topics/create', expect.objectContaining({ categories: ['Database', 'Web Development'], old: {} }));
    });

    it('tetap merender form meski daftar kategori gagal dimuat', async () => {
      Topic.getCategories.mockRejectedValue(new Error('down'));
      const res = makeRes();
      await topicController.createForm({}, res);
      expect(res.render.mock.calls[0][1].categories).toEqual([]);
    });

    it('menyimpan topik valid lalu redirect dengan pesan sukses', async () => {
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(false);
      const create = vi.spyOn(Topic, 'createTopic').mockResolvedValue({ id: 10 });
      const res = makeRes();
      await topicController.store({ body: validTopicPayload }, res);
      expect(create).toHaveBeenCalled();
      expect(res.redirect.mock.calls[0][0]).toMatch(/^\/admin\/topics\?success=/);
    });

    it('menampilkan kembali form dengan error validasi & isian lama', async () => {
      const res = makeRes();
      await topicController.store({ body: { nama: '', levels: [] } }, res);
      const locals = res.render.mock.calls[0][1];
      expect(locals.error).toContain('Nama topik wajib diisi');
      expect(locals.old).toEqual({ nama: '', levels: [] });
    });

    it('menolak nama topik yang sudah ada', async () => {
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(true);
      const res = makeRes();
      await topicController.store({ body: validTopicPayload }, res);
      expect(res.render.mock.calls[0][1].error).toContain('sudah ada di katalog');
    });

    it('menampilkan pesan umum jika penyimpanan gagal', async () => {
      vi.spyOn(Topic, 'isNameTaken').mockRejectedValue(new Error('down'));
      const res = makeRes();
      await topicController.store({ body: validTopicPayload }, res);
      expect(res.render.mock.calls[0][1].error).toBe('Topik gagal disimpan. Silakan coba lagi.');
    });
  });

  describe('editForm & update (UPDATE)', () => {
    it('merender form edit untuk topik yang ada', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(topicOop);
      const res = makeRes();
      await topicController.editForm({ params: { id: '4' } }, res);
      expect(res.render).toHaveBeenCalledWith('topics/edit', expect.objectContaining({ topic: topicOop }));
    });

    it.each([
      [null, 'Topik tidak ditemukan'],
      ['error', 'gagal dimuat'],
    ])('editForm redirect saat kondisi %s', async (hasil, pesan) => {
      const spy = vi.spyOn(Topic, 'getById');
      if (hasil === 'error') spy.mockRejectedValue(new Error('x')); else spy.mockResolvedValue(null);
      const res = makeRes();
      await topicController.editForm({ params: { id: '99' } }, res);
      expect(decodeURIComponent(res.redirect.mock.calls[0][0])).toContain(pesan);
    });

    it('memperbarui topik valid', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(makeTopicInstance(topicOop));
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(false);
      const update = vi.spyOn(Topic, 'updateTopic').mockResolvedValue(topicOop);
      const res = makeRes();
      await topicController.update({ params: { id: '4' }, body: validTopicPayload }, res);
      expect(update).toHaveBeenCalledWith(4, expect.objectContaining({ nama: validTopicPayload.nama }));
      expect(res.redirect.mock.calls[0][0]).toContain('success=');
    });

    it('menampilkan error validasi dengan isian terakhir admin', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(makeTopicInstance(topicOop));
      const res = makeRes();
      await topicController.update({ params: { id: '4' }, body: { ...validTopicPayload, nama: '', levels: 'Pemula' } }, res);
      const locals = res.render.mock.calls[0][1];
      expect(locals.error).toContain('Nama topik wajib diisi');
      expect(locals.topic).toMatchObject({ id: 4, levels: ['Pemula'] });
    });

    it('menolak nama yang dipakai topik lain', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(makeTopicInstance(topicOop));
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(true);
      const res = makeRes();
      await topicController.update({ params: { id: '4' }, body: validTopicPayload }, res);
      expect(res.render.mock.calls[0][1].error).toContain('sudah ada di katalog');
    });

    it('menampilkan error jika semua level dikosongkan (isian level tetap kosong)', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(makeTopicInstance(topicOop));
      const res = makeRes();
      const { levels, ...tanpaLevel } = validTopicPayload;
      await topicController.update({ params: { id: '4' }, body: tanpaLevel }, res);
      const locals = res.render.mock.calls[0][1];
      expect(locals.error).toBe('Pilih minimal satu tingkat pemahaman');
      expect(locals.topic.levels).toEqual([]);
    });

    it.each([
      [null, 'Topik tidak ditemukan'],
      ['error', 'gagal diperbarui'],
    ])('update redirect saat kondisi %s', async (hasil, pesan) => {
      const spy = vi.spyOn(Topic, 'getById');
      if (hasil === 'error') spy.mockRejectedValue(new Error('x')); else spy.mockResolvedValue(null);
      const res = makeRes();
      await topicController.update({ params: { id: '99' }, body: validTopicPayload }, res);
      expect(decodeURIComponent(res.redirect.mock.calls[0][0])).toContain(pesan);
    });
  });

  describe('delete (DELETE)', () => {
    it.each([
      [topicOop, 'berhasil dihapus'],
      [null, 'Topik tidak ditemukan'],
      ['error', 'gagal dihapus'],
    ])('menangani hasil %#', async (hasil, pesan) => {
      const spy = vi.spyOn(Topic, 'deleteTopic');
      if (hasil === 'error') spy.mockRejectedValue(new Error('x')); else spy.mockResolvedValue(hasil);
      const res = makeRes();
      await topicController.delete({ params: { id: '4' } }, res);
      expect(decodeURIComponent(res.redirect.mock.calls[0][0])).toContain(pesan);
    });
  });
});
