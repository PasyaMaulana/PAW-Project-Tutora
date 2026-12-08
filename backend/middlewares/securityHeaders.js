const helmet = require('helmet');

/**
 * Header keamanan HTTP (Week 12) memakai helmet.
 *
 * PENTING: Content Security Policy (CSP) adalah LAPISAN TAMBAHAN (defense in depth),
 * bukan pengganti escape output. Perlindungan utama terhadap XSS tetap:
 * - <%= %> di EJS (auto-escape) untuk semua data pengguna
 * - textContent / escape HTML sebelum render Markdown di JavaScript browser
 *
 * CSP menahan script yang LOLOS dari lapisan utama, misalnya bila suatu saat ada
 * input pengguna yang tidak sengaja ditampilkan dengan <%- %>: browser menolak
 * menjalankan inline script dan event handler seperti onerror= / onclick=.
 */
const contentSecurityPolicy = {
  useDefaults: true,
  directives: {
    defaultSrc: ["'self'"],
    // Hanya script dari server sendiri + web component ikon Iconify. Tanpa 'unsafe-inline':
    // <script> inline dan atribut onxxx= dari input pengguna tidak akan dijalankan.
    scriptSrc: ["'self'", 'https://code.iconify.design'],
    scriptSrcAttr: ["'none'"],
    // 'unsafe-inline' untuk style dibutuhkan web component Iconify (style di shadow DOM);
    // style tidak bisa menjalankan JavaScript sehingga risikonya jauh lebih kecil.
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:'],
    // Iconify mengambil data ikon dari API-nya
    connectSrc: ["'self'", 'https://api.iconify.design', 'https://api.simplesvg.com', 'https://api.unisvg.com'],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    // Aplikasi berjalan di http://localhost saat development; directive ini akan
    // memaksa semua request asset ke https sehingga halaman rusak.
    upgradeInsecureRequests: null,
  },
};

module.exports = helmet({
  contentSecurityPolicy,
  crossOriginEmbedderPolicy: false, // Font & ikon dari CDN tidak mengirim header CORP
});

module.exports.contentSecurityPolicy = contentSecurityPolicy;
