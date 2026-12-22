const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/setup/test-setup.js'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: [['text', { skipFull: false }], 'html'], // Tampilkan semua file, termasuk yang sudah 100%
      reportsDirectory: './coverage',
      include: ['app.js', 'bot/**', 'config/**', 'controllers/**', 'middlewares/**', 'models/**', 'routes/**', 'services/**', 'utils/**'],
      exclude: ['utils/seed.js'], // Script CLI untuk mengisi database, bukan bagian alur aplikasi
    },
  },
});
