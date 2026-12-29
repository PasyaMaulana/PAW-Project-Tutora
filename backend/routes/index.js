const express = require('express');
const webRoutes = require('./web');
const apiRoutes = require('./api');
const adminRoutes = require('./admin');
const monitoringController = require('../controllers/monitoringController');

const router = express.Router();

// Pemantauan kondisi server
router.get('/health', monitoringController.health);
router.get('/ready', monitoringController.ready);

// Hubungkan rute API dan rute Web
router.use('/api', apiRoutes);
router.use('/admin', adminRoutes);
router.use('/', webRoutes);

module.exports = router;

