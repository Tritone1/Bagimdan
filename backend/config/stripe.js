const Stripe = require('stripe');

const placeholderPattern = /placeholder|example|dummy|replace|your[_-]|change[_-]me/i;

const clean = (value) => String(value || '').trim();

const validKey = (value, prefixes, minimumLength = 24) => {
  const key = clean(value);
  return (
    key.length >= minimumLength &&
    prefixes.some((prefix) => key.startsWith(prefix)) &&
    !placeholderPattern.test(key)
  );
};

const secretKey = clean(process.env.STRIPE_SECRET_KEY);
const publishableKey = clean(process.env.STRIPE_PUBLISHABLE_KEY);
const webhookSecret = clean(process.env.STRIPE_WEBHOOK_SECRET);

const secretKeyValid = validKey(secretKey, ['sk_test_', 'sk_live_']);
const publishableKeyValid = validKey(publishableKey, ['pk_test_', 'pk_live_']);
const webhookSecretValid = validKey(webhookSecret, ['whsec_']);

const secretMode = secretKey.startsWith('sk_live_') ? 'live' : 'test';
const publishableMode = publishableKey.startsWith('pk_live_') ? 'live' : 'test';
const keyPairValid =
  secretKeyValid &&
  publishableKeyValid &&
  secretMode === publishableMode;

const stripe = secretKeyValid
  ? new Stripe(secretKey, {
      appInfo: { name: 'Bagimdan', version: '1.0.0' },
    })
  : null;

const publicConfig = {
  enabled: Boolean(stripe && keyPairValid),
  publishableKey: keyPairValid ? publishableKey : null,
  mode: keyPairValid ? publishableMode : null,
};

const stripeErrorResponse = (error, fallbackMessage) => {
  const type = error?.type || '';

  if (type === 'StripeAuthenticationError') {
    return { status: 503, message: 'Stripe credentials are invalid' };
  }
  if (type === 'StripeConnectionError' || type === 'StripeAPIError') {
    return { status: 502, message: 'Stripe is temporarily unavailable' };
  }
  if (type === 'StripeRateLimitError') {
    return { status: 503, message: 'Stripe is busy; please try again shortly' };
  }
  if (
    type === 'StripeInvalidRequestError' ||
    type === 'StripeCardError' ||
    type === 'StripeIdempotencyError'
  ) {
    return { status: 400, message: error.message || fallbackMessage };
  }
  return { status: 500, message: fallbackMessage };
};

module.exports = {
  stripe,
  publicConfig,
  keyPairValid,
  webhookSecret,
  webhookSecretValid,
  stripeErrorResponse,
};
