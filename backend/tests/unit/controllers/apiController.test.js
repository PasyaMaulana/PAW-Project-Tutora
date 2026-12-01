import { describe, it, expect, vi } from 'vitest';
const Topic = require('../../../models/topicModel');
const sequelize = require('../../../config/database');
const apiController = require('../../../controllers/apiController');
const { topicOop, validTopicPayload } = require('../../fixtures/topics');

function makeRes() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
}
const body = (res) => res.json.mock.calls[0][0];

describe('controllers/apiController', () => {
  describe('status', () => {
    it('melaporkan database connected', async () => {
      vi.spyOn(sequelize, 'authenticate').mockResolvedValue();
      const res = makeRes();
      await apiController.status({}, res);
      expect(body(res)).toMatchObject({ status: 'ok', app: 'Tutora', database: { status: 'connected' } });
    });

    it('melaporkan database disconnected tanpa membuat server error', async () => {
      vi.spyOn(sequelize, 'authenticate').mockRejectedValue(new Error('down'));
      const res = makeRes();
      await apiController.status({}, res);
      expect(body(res).database.status).toBe('disconnected');
    });
  });

  describe('getAll & getById', () => {
    it('mengembalikan seluruh topik beserta total', async () => {
      vi.spyOn(Topic, 'getAll').mockResolvedValue([topicOop]);
      const res = makeRes();
      await apiController.getAll({}, res);
      expect(body(res)).toEqual({ success: true, total: 1, data: [topicOop] });
    });

    it('mengembalikan 500 jika database gagal', async () => {
      vi.spyOn(Topic, 'getAll').mockRejectedValue(new Error('down'));
      const res = makeRes();
      await apiController.getAll({}, res);
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('mengembalikan detail topik', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(topicOop);
      const res = makeRes();
      await apiController.getById({ params: { id: '4' } }, res);
      expect(body(res).data).toEqual(topicOop);
    });

    it.each([
      [null, 404],
      ['error', 500],
    ])('getById menangani kondisi %s -> %i', async (kondisi, status) => {
      const spy = vi.spyOn(Topic, 'getById');
      if (kondisi === 'error') spy.mockRejectedValue(new Error('x')); else spy.mockResolvedValue(null);
      const res = makeRes();
      await apiController.getById({ params: { id: '99' } }, res);
      expect(res.status).toHaveBeenCalledWith(status);
    });
  });

  describe('create', () => {
    it('menyimpan topik valid dengan status 201', async () => {
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(false);
      const create = vi.spyOn(Topic, 'createTopic').mockResolvedValue({ id: 10, ...validTopicPayload });
      const res = makeRes();
      await apiController.create({ body: validTopicPayload }, res);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(create).toHaveBeenCalledWith(expect.objectContaining({ nama: validTopicPayload.nama }));
    });

    it('menolak data tidak valid dengan 400', async () => {
      const res = makeRes();
      await apiController.create({ body: { nama: '' } }, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(body(res).errors.length).toBeGreaterThan(0);
    });

    it('menolak nama kembar dengan 409', async () => {
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(true);
      const res = makeRes();
      await apiController.create({ body: validTopicPayload }, res);
      expect(res.status).toHaveBeenCalledWith(409);
    });

    it('mengembalikan 500 tanpa membocorkan detail error', async () => {
      vi.spyOn(Topic, 'isNameTaken').mockRejectedValue(new Error('SequelizeConnectionError detail rahasia'));
      const res = makeRes();
      await apiController.create({ body: validTopicPayload }, res);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(JSON.stringify(body(res))).not.toContain('rahasia');
    });
  });

  describe('update', () => {
    it('memperbarui sebagian field', async () => {
      vi.spyOn(Topic, 'getById').mockResolvedValue(topicOop);
      const update = vi.spyOn(Topic, 'updateTopic').mockResolvedValue({ ...topicOop, deskripsi: 'Baru' });
      const res = makeRes();
      await apiController.update({ params: { id: '4' }, body: { deskripsi: 'Baru' } }, res);
      expect(update).toHaveBeenCalledWith(4, { deskripsi: 'Baru' });
      expect(body(res).data.deskripsi).toBe('Baru');
    });

    it.each([
      ['data tidak valid', { body: { levels: ['Expert'] } }, 400],
      ['topik tidak ada', { notFound: true, body: { deskripsi: 'x' } }, 404],
      ['nama kembar', { taken: true, body: { nama: 'OOP' } }, 409],
      ['database error', { error: true, body: { deskripsi: 'x' } }, 500],
    ])('menangani %s', async (_, opt, status) => {
      const getById = vi.spyOn(Topic, 'getById');
      if (opt.error) getById.mockRejectedValue(new Error('x'));
      else getById.mockResolvedValue(opt.notFound ? null : topicOop);
      vi.spyOn(Topic, 'isNameTaken').mockResolvedValue(Boolean(opt.taken));
      const res = makeRes();
      await apiController.update({ params: { id: '4' }, body: opt.body }, res);
      expect(res.status).toHaveBeenCalledWith(status);
    });
  });

  describe('delete', () => {
    it.each([
      [topicOop, undefined],
      [null, 404],
      ['error', 500],
    ])('menangani hasil %#', async (hasil, status) => {
      const spy = vi.spyOn(Topic, 'deleteTopic');
      if (hasil === 'error') spy.mockRejectedValue(new Error('x')); else spy.mockResolvedValue(hasil);
      const res = makeRes();
      await apiController.delete({ params: { id: '4' } }, res);
      if (status) expect(res.status).toHaveBeenCalledWith(status);
      else expect(body(res)).toMatchObject({ success: true, data: topicOop });
    });
  });
});
