const path = require('path');

const configuredUploadDir = String(process.env.UPLOAD_DIR || '').trim();
const uploadDir = configuredUploadDir
  ? path.resolve(__dirname, '..', configuredUploadDir)
  : path.resolve(__dirname, '..', 'public', 'uploads');

module.exports = { uploadDir };
