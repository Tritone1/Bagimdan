const crypto = require('crypto');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const db = require('../config/database');

const flags = new Set(process.argv.slice(2));
const rawEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const normalizeEmail = (value) => {
  const [localPart, domainPart] = value.split('@');
  if (!localPart || !domainPart) return value;
  if (!['gmail.com', 'googlemail.com'].includes(domainPart)) return value;
  return `${localPart.split('+')[0].replaceAll('.', '')}@gmail.com`;
};
const email = normalizeEmail(rawEmail);
const firstName = String(process.env.ADMIN_FIRST_NAME || 'Bagimdan').trim();
const lastName = String(process.env.ADMIN_LAST_NAME || 'Administrator').trim();
const generatePassword = flags.has('--generate-password');
const allowPromotion =
  flags.has('--allow-promotion') ||
  process.env.ADMIN_ALLOW_PROMOTION === 'true';
const rotatePassword =
  generatePassword ||
  flags.has('--rotate-password') ||
  process.env.ADMIN_ROTATE_PASSWORD === 'true';

const generatedPassword = generatePassword
  ? `Bg!${crypto.randomBytes(18).toString('base64url')}9a`
  : null;
const password = String(process.env.ADMIN_PASSWORD || generatedPassword || '');

const validate = () => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set ADMIN_EMAIL to a valid email address');
  }
  if (generatePassword && process.env.NODE_ENV === 'production') {
    throw new Error('Generated admin passwords are disabled in production; set ADMIN_PASSWORD');
  }
  if (
    password.length < 12 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new Error(
      'ADMIN_PASSWORD must contain at least 12 characters, uppercase, lowercase, a number, and a symbol'
    );
  }
};

const bootstrap = async () => {
  validate();
  const client = await db.getClient();
  let admin;

  try {
    await client.query('BEGIN');
    const existing = await client.query(
      'SELECT id, email, role FROM users WHERE email=ANY($1::text[]) FOR UPDATE',
      [[...new Set([email, rawEmail])]]
    );
    if (existing.rows.length > 1) {
      throw new Error(
        'Both normalized and unnormalized versions of ADMIN_EMAIL already exist; resolve the duplicate manually'
      );
    }
    const current = existing.rows[0];

    if (current && current.email !== email) {
      await client.query('UPDATE users SET email=$1 WHERE id=$2', [
        email,
        current.id,
      ]);
      current.email = email;
    }

    if (current && current.role !== 'admin' && !allowPromotion) {
      throw new Error(
        `The account ${email} already has role ${current.role}. Use a different ADMIN_EMAIL or explicitly allow promotion.`
      );
    }

    if (!current) {
      const passwordHash = await bcrypt.hash(password, 12);
      const inserted = await client.query(
        `INSERT INTO users
           (email, password_hash, first_name, last_name, role, is_active, email_verified_at)
         VALUES ($1,$2,$3,$4,'admin',true,NOW())
         RETURNING id, email, first_name, last_name, role`,
        [email, passwordHash, firstName, lastName]
      );
      admin = inserted.rows[0];
    } else {
      const fields = [
        "role='admin'",
        'is_active=true',
        'email_verified_at=COALESCE(email_verified_at,NOW())',
        'updated_at=NOW()',
      ];
      const values = [current.id, firstName, lastName];

      fields.push('first_name=$2', 'last_name=$3');
      if (rotatePassword) {
        values.push(await bcrypt.hash(password, 12));
        fields.push(`password_hash=$${values.length}`);
      }

      const updated = await client.query(
        `UPDATE users SET ${fields.join(', ')}
         WHERE id=$1
         RETURNING id, email, first_name, last_name, role`,
        values
      );
      admin = updated.rows[0];

      if (rotatePassword || current.role !== 'admin') {
        await client.query(
          `UPDATE refresh_sessions
           SET revoked_at=COALESCE(revoked_at,NOW()),
               revoke_reason=COALESCE(revoke_reason,'admin_credentials_changed')
           WHERE user_id=$1`,
          [current.id]
        );
      }
    }

    await client.query(
      'DELETE FROM email_verification_tokens WHERE user_id=$1',
      [admin.id]
    );
    await client.query('DELETE FROM password_reset_tokens WHERE user_id=$1', [
      admin.id,
    ]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }

  const stored = await db.query(
    'SELECT password_hash FROM users WHERE id=$1 AND role=$2 AND is_active=true',
    [admin.id, 'admin']
  );
  if (!stored.rows[0] || !(await bcrypt.compare(password, stored.rows[0].password_hash))) {
    throw new Error('Admin credential verification failed');
  }

  console.log(`Admin account ready: ${admin.email}`);
  if (generatedPassword) {
    console.log(`Temporary password (shown once): ${generatedPassword}`);
    console.log('Sign in and change this password immediately from My Profile.');
  }
};

bootstrap()
  .catch((error) => {
    console.error(`Admin bootstrap failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => db.pool.end());
