const { parseArgs } = require('node:util');
const { percentile } = require('../utils/statistics');

/**
 * Script load testing (Week 15). Mengirim request HTTP sungguhan ke server yang sedang berjalan.
 *
 *   npm run test:load
 *   npm run test:load -- --requests 500 --concurrency 50 --endpoints /health,/api/topics
 *
 * Hanya mengirim GET. Jangan memakai endpoint yang memanggil Gemini.
 */

/**
 * Mengirim satu request dan mengukur durasinya sampai body selesai diterima.
 * @param {string} url - Alamat lengkap yang diuji.
 * @param {number} timeoutMs - Batas waktu tunggu.
 * @returns {Promise<{ result: number|'timeout'|'gagal terhubung', ms: number }>}
 */
async function hit(url, timeoutMs) {
  const start = performance.now();
  let result;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'manual' });
    await res.arrayBuffer();
    result = res.status;
  } catch (err) {
    result = err.name === 'TimeoutError' ? 'timeout' : 'gagal terhubung';
  }
  return { result, ms: performance.now() - start };
}

/**
 * Menguji satu endpoint: sejumlah worker mengambil giliran request sampai jumlahnya habis.
 * @param {string} url - Alamat lengkap yang diuji.
 * @param {{ requests: number, concurrency: number, timeoutMs: number }} options
 * @returns {Promise<{ p50: number|null, p95: number|null, p99: number|null, rps: number,
 *                     success: number, failed: number, results: Object<string, number> }>}
 *          Persentil hanya dihitung dari request yang mendapat respons HTTP.
 */
async function testEndpoint(url, { requests, concurrency, timeoutMs }) {
  const durations = [];
  const results = {};
  let sent = 0;

  async function worker() {
    while (sent < requests) {
      sent += 1;
      const { result, ms } = await hit(url, timeoutMs);
      results[result] = (results[result] || 0) + 1;
      if (typeof result === 'number') durations.push(ms);
    }
  }

  const start = performance.now();
  await Promise.all(Array.from({ length: concurrency }, worker));
  const seconds = (performance.now() - start) / 1000;

  const success = Object.entries(results).reduce((sum, [key, n]) => (key >= 200 && key < 400 ? sum + n : sum), 0);
  return {
    p50: percentile(durations, 50),
    p95: percentile(durations, 95),
    p99: percentile(durations, 99),
    rps: durations.length / seconds,
    success,
    failed: requests - success,
    results,
  };
}

function readOptions() {
  const { values } = parseArgs({
    options: {
      url: { type: 'string', default: 'http://localhost:3000' },
      requests: { type: 'string', default: '200' },
      concurrency: { type: 'string', default: '20' },
      endpoints: { type: 'string', default: '/health,/,/api/topics' },
      timeout: { type: 'string', default: '10000' },
    },
  });
  const number = (name) => {
    const n = Number(values[name]);
    if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} harus bilangan bulat minimal 1`);
    return n;
  };
  const endpoints = values.endpoints.split(',').map((e) => e.trim()).filter(Boolean);
  // Git Bash mengubah argumen "/" menjadi path Windows, sehingga yang diuji bukan endpoint aplikasi
  const invalid = endpoints.find((e) => !e.startsWith('/'));
  if (invalid) throw new Error(`Endpoint "${invalid}" harus diawali "/". Di Git Bash, jalankan dengan MSYS_NO_PATHCONV=1.`);
  return {
    url: values.url.replace(/\/$/, ''),
    endpoints,
    requests: number('requests'),
    concurrency: number('concurrency'),
    timeoutMs: number('timeout'),
  };
}

async function main() {
  const { url, endpoints, ...options } = readOptions();
  const check = await hit(`${url}/health`, options.timeoutMs);
  if (check.result !== 200) {
    throw new Error(`Server di ${url} belum siap (/health: ${check.result}). Jalankan "npm start" lebih dulu.`);
  }

  console.log(`Target         : ${url}`);
  console.log(`Jumlah request : ${options.requests} per endpoint`);
  console.log(`Concurrency    : ${options.concurrency}`);

  const ms = (value) => (value === null ? '-' : `${value.toFixed(1)} ms`);
  const rows = {};
  for (const endpoint of endpoints) {
    const r = await testEndpoint(url + endpoint, options);
    rows[endpoint] = {
      p50: ms(r.p50),
      p95: ms(r.p95),
      p99: ms(r.p99),
      RPS: Math.round(r.rps),
      Berhasil: r.success,
      Gagal: r.failed,
      'HTTP Status': Object.entries(r.results).map(([key, n]) => `${key}: ${n}`).join(', '),
    };
  }
  console.table(rows);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`❌ ${err.message}`);
    process.exitCode = 1;
  });
}

module.exports = { testEndpoint };
