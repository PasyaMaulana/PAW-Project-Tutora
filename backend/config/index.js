const path = require('path');
// File .env milik backend berada di backend/.env
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

module.exports = {
  appName: 'Tutora',
  appVersion: 'v1.0',
  port: process.env.PORT || 3000,
  logDir: path.join(__dirname, '..', 'logs'),
  logFile: 'logger.md',
};

