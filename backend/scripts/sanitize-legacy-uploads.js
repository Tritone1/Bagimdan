require('dotenv').config();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('../config/database');
const {
  sanitizeImageBuffer,
  uploadDir,
} = require('../middleware/upload');

const sanitizedNamePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i;

const updateReferences = async (client, oldUrl, newUrl) => {
  const products = await client.query(
    `UPDATE products
     SET image_url=$1, updated_at=NOW()
     WHERE image_url=$2`,
    [newUrl, oldUrl]
  );
  const productImages = await client.query(
    'UPDATE product_images SET image_url=$1 WHERE image_url=$2',
    [newUrl, oldUrl]
  );
  const farmerProfiles = await client.query(
    `UPDATE farmer_profiles
     SET profile_image=$1, updated_at=NOW()
     WHERE profile_image=$2`,
    [newUrl, oldUrl]
  );
  return products.rowCount + productImages.rowCount + farmerProfiles.rowCount;
};

async function run() {
  const names = await fs.promises.readdir(uploadDir);
  const legacyNames = names.filter(
    (name) => name !== '.gitkeep' && !sanitizedNamePattern.test(name)
  );
  const results = [];

  for (const name of legacyNames) {
    const oldPath = path.resolve(uploadDir, name);
    if (!oldPath.startsWith(`${path.resolve(uploadDir)}${path.sep}`)) continue;

    const oldUrl = `/uploads/${name}`;
    const sanitized = await sanitizeImageBuffer(await fs.promises.readFile(oldPath));
    const newName = `${crypto.randomUUID()}.webp`;
    const newPath = path.resolve(uploadDir, newName);
    const newUrl = `/uploads/${newName}`;
    await fs.promises.writeFile(newPath, sanitized, { flag: 'wx' });

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const referencesUpdated = await updateReferences(client, oldUrl, newUrl);
      await client.query('COMMIT');
      await fs.promises.unlink(oldPath);
      results.push({ oldUrl, newUrl, referencesUpdated });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      await fs.promises.unlink(newPath).catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  console.log(JSON.stringify({
    legacyFilesFound: legacyNames.length,
    sanitizedFiles: results,
  }, null, 2));
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => db.pool.end());
