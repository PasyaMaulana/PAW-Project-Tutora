const express = require('express');
const topicController = require('../controllers/topicController');
const chatController = require('../controllers/chatController');

const router = express.Router();

// Beranda & katalog topik (publik, hanya lihat)
router.get('/', topicController.index);

// Halaman AI Tutor (chat berbasis Gemini)
router.get('/assistant', chatController.page);

// Halaman Riwayat Belajar (riwayat disimpan di localStorage browser)
router.get('/riwayat', chatController.historyPage);

module.exports = router;
