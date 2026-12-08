/**
 * Unit test fitur keamanan Week 12:
 * validasi kata pencarian, batas ID, pencarian aman (parameterized), konfigurasi CSP,
 * dan kepatuhan view terhadap CSP.
 */
import { describe, it, expect, vi } from 'vitest';
const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const Topic = require('../../../models/topicModel');
const { validateSearch, SEARCH_MAX_LENGTH } = require('../../../utils/topicValidator');
const { parseId, MAX_DB_INTEGER } = require('../../../utils/format');
const { contentSecurityPolicy } = require('../../../middlewares/securityHeaders');

describe('validasi kata pencarian (validateSearch)', () => {
  it('membuang spasi di awal & akhir (sanitasi)', () => {
    expect(validateSearch('   oop   ')).toEqual({ q: 'oop', error: null });
  });

  it('tidak membuang karakter khusus: payload dicari apa adanya', () => {
    expect(validateSearch("' OR '1'='1").q).toBe("' OR '1'='1");
    expect(validateSearch('<b>tes</b>').q).toBe('<b>tes</b>');
  });

  it('menolak kata pencarian lebih dari 100 karakter', () => {
    const hasil = validateSearch('a'.repeat(SEARCH_MAX_LENGTH + 1));
    expect(hasil.error).toBe('Kata pencarian maksimal 100 karakter');
  });

  it('menolak tipe data selain teks (misalnya ?q=a&q=b menjadi array)', () => {
    expect(validateSearch(['a', 'b']).error).toBe('Kata pencarian tidak valid');
  });

  it('menganggap parameter yang tidak dikirim sebagai pencarian kosong', () => {
    expect(validateSearch(undefined)).toEqual({ q: '', error: null });
  });
});

describe('batas ID (parseId)', () => {
  it('menerima ID sampai batas INTEGER PostgreSQL', () => {
    expect(parseId(String(MAX_DB_INTEGER))).toBe(MAX_DB_INTEGER);
  });

  it('menolak angka yang sangat besar tanpa query ke database', () => {
    expect(parseId('99999999999')).toBeNull();
    expect(parseId(String(MAX_DB_INTEGER + 1))).toBeNull();
  });
});

describe('Topic.search (aman dari SQL Injection)', () => {
  it('mengirim payload sebagai NILAI parameter, bukan bagian perintah SQL', async () => {
    const findAll = vi.spyOn(Topic, 'findAll').mockResolvedValue([]);

    await Topic.search("' OR '1'='1");

    const where = findAll.mock.calls[0][0].where;
    const kondisi = where[Op.or];
    expect(kondisi).toHaveLength(3);
    expect(kondisi[0].nama[Op.iLike]).toBe("%' OR '1'='1%");
  });

  it('meng-escape wildcard LIKE (% dan _) agar dicari apa adanya', async () => {
    const findAll = vi.spyOn(Topic, 'findAll').mockResolvedValue([]);
    await Topic.search('100%_a');
    expect(findAll.mock.calls[0][0].where[Op.or][0].nama[Op.iLike]).toBe('%100\\%\\_a%');
  });

  it('kata pencarian kosong mengembalikan semua topik', async () => {
    const getAll = vi.spyOn(Topic, 'getAll').mockResolvedValue([{ id: 1 }]);
    expect(await Topic.search('   ')).toEqual([{ id: 1 }]);
    expect(getAll).toHaveBeenCalled();
  });
});

describe('Content Security Policy (helmet)', () => {
  const d = contentSecurityPolicy.directives;

  it('tidak mengizinkan inline script maupun event handler (onerror=, onclick=)', () => {
    expect(d.scriptSrc).not.toContain("'unsafe-inline'");
    expect(d.scriptSrcAttr).toEqual(["'none'"]);
  });

  it('hanya mengizinkan script dari server sendiri dan Iconify', () => {
    expect(d.scriptSrc).toEqual(["'self'", 'https://code.iconify.design']);
    expect(d.objectSrc).toEqual(["'none'"]);
    expect(d.frameAncestors).toEqual(["'none'"]);
  });

  it('tidak memaksa https saat berjalan di localhost', () => {
    expect(d.upgradeInsecureRequests).toBeNull();
  });
});

describe('kepatuhan CSP pada view EJS', () => {
  const viewsDir = path.join(__dirname, '../../../../frontend/views');
  const semuaFile = (dir) => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? semuaFile(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    .filter((f) => f.endsWith('.ejs'));

  it('tidak ada inline <script> tanpa src maupun atribut event handler (on...=)', () => {
    const pelanggaran = [];
    for (const file of semuaFile(viewsDir)) {
      const isi = fs.readFileSync(file, 'utf8');
      // Payload contoh di dalam nilai atribut (placeholder, data-fill-value) hanyalah teks, bukan tag.
      const tanpaNilaiAtribut = isi.replace(/="[^"]*"/g, '=""');
      if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(tanpaNilaiAtribut)) pelanggaran.push(`${path.basename(file)}: inline <script>`);
      if (/\son[a-z]+="/i.test(isi)) pelanggaran.push(`${path.basename(file)}: event handler inline`);
    }
    expect(pelanggaran).toEqual([]);
  });
});

