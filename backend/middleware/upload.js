const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const sharp = require('sharp');
const { uploadDir } = require('../config/uploads');
const { persistUploadedImage } = require('../services/imageStorage');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const MAX_INPUT_PIXELS = parseInt(
  process.env.MAX_IMAGE_PIXELS || '40000000',
  10
);
const MAX_OUTPUT_DIMENSION = parseInt(
  process.env.MAX_IMAGE_DIMENSION || '2400',
  10
);
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.has(String(file.mimetype).toLowerCase())) {
    return cb(null, true);
  }
  const error = new Error('Only JPEG, PNG, and WebP images are allowed');
  error.status = 400;
  return cb(error);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10),
    files: 1,
    fields: 10,
    parts: 11,
  },
  fileFilter,
});

const detectImageSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) return 'jpeg';
  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    )
  ) return 'png';
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) return 'webp';
  return null;
};

const sanitizeImageBuffer = async (buffer) => {
  const signatureFormat = detectImageSignature(buffer);
  if (!signatureFormat) {
    throw new Error('The uploaded file is not a valid JPEG, PNG, or WebP image');
  }

  const image = sharp(buffer, {
    failOn: 'error',
    limitInputPixels: MAX_INPUT_PIXELS,
    sequentialRead: true,
  });
  const metadata = await image.metadata();
  if (
    metadata.format !== signatureFormat ||
    !metadata.width ||
    !metadata.height
  ) {
    throw new Error('The uploaded image is damaged or its file type is misleading');
  }

  return image
    .rotate()
    .resize({
      width: MAX_OUTPUT_DIMENSION,
      height: MAX_OUTPUT_DIMENSION,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({
      quality: 85,
      alphaQuality: 90,
      effort: 4,
    })
    .toBuffer();
};

const secureImageUpload = (req, res, next) => {
  upload.single('image')(req, res, async (uploadError) => {
    if (uploadError) {
      const isSizeError =
        uploadError instanceof multer.MulterError &&
        uploadError.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({
        error: isSizeError
          ? 'Image is larger than the allowed upload limit'
          : uploadError.message || 'Image upload failed',
      });
    }
    if (!req.file) return next();

    try {
      const sanitizedBuffer = await sanitizeImageBuffer(req.file.buffer);
      const filename = `${crypto.randomUUID()}.webp`;
      req.file = {
        ...req.file,
        buffer: sanitizedBuffer,
        filename,
        path: path.join(uploadDir, filename),
        mimetype: 'image/webp',
        size: sanitizedBuffer.length,
      };
      return next();
    } catch (error) {
      return res.status(400).json({
        error: error.message || 'The uploaded image could not be validated',
      });
    }
  });
};

module.exports = {
  secureImageUpload,
  persistUploadedImage,
  sanitizeImageBuffer,
  detectImageSignature,
  uploadDir,
};
