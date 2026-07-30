const fs = require('fs');
const path = require('path');
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { uploadDir } = require('../config/uploads');

const storageDriver = String(process.env.STORAGE_DRIVER || 'filesystem')
  .trim()
  .toLowerCase();
const useS3 = storageDriver === 's3';
const bucketName = String(process.env.AWS_S3_BUCKET_NAME || '').trim();

let s3Client;

const getS3Client = () => {
  if (!useS3) return null;
  if (!s3Client) {
    s3Client = new S3Client({
      endpoint: process.env.AWS_ENDPOINT_URL,
      region: process.env.AWS_DEFAULT_REGION || 'auto',
      forcePathStyle:
        String(process.env.AWS_S3_URL_STYLE || '').toLowerCase() === 'path',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  return s3Client;
};

const safeKey = (value) => {
  const raw = String(value || '').trim();
  const key = raw.startsWith('/uploads/')
    ? raw.slice('/uploads/'.length)
    : path.basename(raw);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/.test(key)) return null;
  return key;
};

const imageUrlFor = (filename) => `/uploads/${filename}`;

const persistUploadedImage = async (file) => {
  if (!file?.buffer || !file?.filename) {
    throw new Error('No validated image is available to save');
  }

  if (useS3) {
    await getS3Client().send(new PutObjectCommand({
      Bucket: bucketName,
      Key: file.filename,
      Body: file.buffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=86400',
    }));
  } else {
    await fs.promises.mkdir(uploadDir, { recursive: true });
    await fs.promises.writeFile(
      path.join(uploadDir, file.filename),
      file.buffer,
      { flag: 'wx' }
    );
  }

  return imageUrlFor(file.filename);
};

const removeUploadedImage = async (value) => {
  const key = safeKey(value?.filename || value?.path || value);
  if (!key) return;

  if (useS3) {
    await getS3Client().send(new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    }));
    return;
  }

  await fs.promises.unlink(path.join(uploadDir, key)).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
};

const readUploadedImage = async (value) => {
  const key = safeKey(value);
  if (!key) return null;

  if (useS3) {
    try {
      const object = await getS3Client().send(new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      }));
      const bytes = await object.Body.transformToByteArray();
      return {
        buffer: Buffer.from(bytes),
        contentType: object.ContentType || 'image/webp',
      };
    } catch (error) {
      if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
        return null;
      }
      throw error;
    }
  }

  try {
    return {
      buffer: await fs.promises.readFile(path.join(uploadDir, key)),
      contentType: 'image/webp',
    };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};

const serveUploadedImage = async (req, res, next) => {
  if (!useS3) return next();

  try {
    const key = safeKey(req.params.filename);
    if (!key) return res.status(404).json({ error: 'Image not found' });
    const object = await getS3Client().send(new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    }));

    res.setHeader('Content-Type', object.ContentType || 'image/webp');
    res.setHeader('Cache-Control', object.CacheControl || 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    if (object.ContentLength) res.setHeader('Content-Length', String(object.ContentLength));
    return object.Body.pipe(res);
  } catch (error) {
    if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
      return res.status(404).json({ error: 'Image not found' });
    }
    return next(error);
  }
};

module.exports = {
  storageDriver,
  useS3,
  persistUploadedImage,
  removeUploadedImage,
  readUploadedImage,
  serveUploadedImage,
};
