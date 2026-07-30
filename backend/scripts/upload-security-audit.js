require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const {
  detectImageSignature,
  sanitizeImageBuffer,
} = require('../middleware/upload');
const {
  persistUploadedImage,
  readUploadedImage,
  removeUploadedImage,
} = require('../services/imageStorage');

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const expectRejected = async (buffer, message) => {
  try {
    await sanitizeImageBuffer(buffer);
  } catch {
    return;
  }
  throw new Error(message);
};

async function run() {
  const validPngPath = path.resolve(
    __dirname,
    '..',
    '..',
    'mobile-expo',
    'assets',
    'images',
    'icon.png'
  );
  const validPng = await fs.promises.readFile(validPngPath);
  assert(detectImageSignature(validPng) === 'png', 'PNG signature was not detected');

  const sanitized = await sanitizeImageBuffer(validPng);
  const sanitizedMetadata = await sharp(sanitized).metadata();
  assert(sanitizedMetadata.format === 'webp', 'Accepted image was not converted to WebP');
  assert(
    sanitizedMetadata.width <= 2400 && sanitizedMetadata.height <= 2400,
    'Accepted image exceeded safe output dimensions'
  );
  assert(
    !sanitizedMetadata.exif &&
    !sanitizedMetadata.iptc &&
    !sanitizedMetadata.xmp,
    'Image metadata was not removed'
  );

  const storageFilename = `${crypto.randomUUID()}.webp`;
  const storedUrl = await persistUploadedImage({
    filename: storageFilename,
    buffer: sanitized,
  });
  const storedImage = await readUploadedImage(storedUrl);
  assert(storedUrl === `/uploads/${storageFilename}`, 'Stored image URL is invalid');
  assert(storedImage?.buffer?.equals(sanitized), 'Stored image could not be read back');
  await removeUploadedImage(storedUrl);
  assert(
    !(await readUploadedImage(storedUrl)),
    'Stored image could not be removed'
  );

  const polyglotMarker = '<script>malicious-polyglot-marker</script>';
  const polyglot = Buffer.concat([validPng, Buffer.from(polyglotMarker)]);
  const sanitizedPolyglot = await sanitizeImageBuffer(polyglot);
  assert(
    !sanitizedPolyglot.includes(Buffer.from(polyglotMarker)),
    'Appended non-image payload survived re-encoding'
  );

  await expectRejected(
    Buffer.from('<svg><script>alert(1)</script></svg>'),
    'SVG content was accepted'
  );
  await expectRejected(
    Buffer.from([0xff, 0xd8, 0xff, ...Buffer.from('<html>not an image</html>')]),
    'Spoofed JPEG signature was accepted'
  );
  await expectRejected(
    Buffer.from('plain text pretending to be a PNG'),
    'Plain text upload was accepted'
  );

  console.log(JSON.stringify({
    signatureValidationPassed: true,
    imageDecodedSuccessfully: true,
    standardizedToWebp: true,
    outputDimensionsLimited: true,
    metadataRemoved: true,
    storageRoundTripPassed: true,
    appendedPayloadRemoved: true,
    svgRejected: true,
    spoofedJpegRejected: true,
    plainTextRejected: true,
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
