const insecureValue = /placeholder|your_|dummy|change[-_ ]?me|change[-_ ]?in[-_ ]?production|dev[_-]|example\.com/i;

const required = (name, errors) => {
  const value = String(process.env[name] || '').trim();
  if (!value) errors.push(`${name} is required`);
  return value;
};

const validUrl = (name, value, errors, { https = false } = {}) => {
  try {
    const parsed = new URL(value);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      errors.push(`${name} must use http or https`);
    }
    if (https && parsed.protocol !== 'https:') {
      errors.push(`${name} must use https in production`);
    }
  } catch {
    errors.push(`${name} must be a valid absolute URL`);
  }
};

const validateEnvironment = () => {
  if (process.env.NODE_ENV !== 'production') return;

  const errors = [];
  const databaseUrl = required('DATABASE_URL', errors);
  const jwtSecret = required('JWT_SECRET', errors);
  const refreshSecret = required('JWT_REFRESH_SECRET', errors);
  const frontendUrl = required('FRONTEND_URL', errors);
  const emailHost = required('EMAIL_HOST', errors);
  const emailUser = required('EMAIL_USER', errors);
  const emailPassword = required('EMAIL_PASS', errors);
  const emailFrom = required('EMAIL_FROM', errors);
  const geminiKey = required('GEMINI_API_KEY', errors);
  const storageDriver = String(process.env.STORAGE_DRIVER || 'filesystem')
    .trim()
    .toLowerCase();

  if (databaseUrl && !/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
    errors.push('DATABASE_URL must be a PostgreSQL connection URL');
  }

  for (const [name, value] of [
    ['JWT_SECRET', jwtSecret],
    ['JWT_REFRESH_SECRET', refreshSecret],
  ]) {
    if (value && (value.length < 32 || insecureValue.test(value))) {
      errors.push(`${name} must be a unique secure value of at least 32 characters`);
    }
  }
  if (jwtSecret && refreshSecret && jwtSecret === refreshSecret) {
    errors.push('JWT_SECRET and JWT_REFRESH_SECRET must be different');
  }

  if (frontendUrl) validUrl('FRONTEND_URL', frontendUrl, errors, { https: true });
  for (const origin of String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)) {
    validUrl('CORS_ORIGINS', origin, errors, { https: true });
  }

  for (const [name, value] of [
    ['EMAIL_HOST', emailHost],
    ['EMAIL_USER', emailUser],
    ['EMAIL_PASS', emailPassword],
    ['EMAIL_FROM', emailFrom],
    ['GEMINI_API_KEY', geminiKey],
  ]) {
    if (value && insecureValue.test(value)) {
      errors.push(`${name} contains a placeholder value`);
    }
  }

  if (process.env.REFRESH_COOKIE_SECURE !== 'true') {
    errors.push('REFRESH_COOKIE_SECURE must be true in production');
  }
  const sameSite = String(process.env.REFRESH_COOKIE_SAME_SITE || 'lax').toLowerCase();
  if (!['strict', 'lax', 'none'].includes(sameSite)) {
    errors.push('REFRESH_COOKIE_SAME_SITE must be strict, lax, or none');
  }

  if (!['filesystem', 's3'].includes(storageDriver)) {
    errors.push('STORAGE_DRIVER must be filesystem or s3');
  }
  if (storageDriver === 's3') {
    const storageValues = {};
    for (const name of [
      'AWS_ENDPOINT_URL',
      'AWS_ACCESS_KEY_ID',
      'AWS_SECRET_ACCESS_KEY',
      'AWS_S3_BUCKET_NAME',
    ]) {
      storageValues[name] = required(name, errors);
    }
    if (storageValues.AWS_ENDPOINT_URL) {
      validUrl(
        'AWS_ENDPOINT_URL',
        storageValues.AWS_ENDPOINT_URL,
        errors,
        { https: true }
      );
    }
    for (const name of [
      'AWS_ACCESS_KEY_ID',
      'AWS_SECRET_ACCESS_KEY',
      'AWS_S3_BUCKET_NAME',
    ]) {
      if (storageValues[name] && insecureValue.test(storageValues[name])) {
        errors.push(`${name} contains a placeholder value`);
      }
    }
  }
  if (process.env.RAILWAY_ENVIRONMENT_ID && storageDriver !== 's3') {
    errors.push(
      'STORAGE_DRIVER must be s3 on Railway so uploaded listing images survive deployments'
    );
  }

  if (errors.length) {
    throw new Error(
      `Production environment validation failed:\n- ${errors.join('\n- ')}`
    );
  }
};

module.exports = { validateEnvironment };
