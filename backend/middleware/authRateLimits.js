const rateLimit = require('express-rate-limit');

const isDevelopment = () => process.env.NODE_ENV !== 'production';

const createAuthRateLimiter = ({
  windowMs,
  max,
  code,
  error,
  skipSuccessfulRequests = false,
}) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: isDevelopment,
    skipSuccessfulRequests,
    message: { error, code },
  });

// Successful sign-ins are not counted. Session checks and refresh-token rotation
// are intentionally not routed through this limiter.
const loginLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'AUTH_RATE_LIMITED',
  error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
  skipSuccessfulRequests: true,
});

const registrationLimiter = createAuthRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  code: 'REGISTRATION_RATE_LIMITED',
  error: 'Too many registration attempts. Please try again later.',
});

const resendVerificationLimiter = createAuthRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  code: 'EMAIL_RATE_LIMITED',
  error: 'Too many verification email requests. Please try again later.',
});

const forgotPasswordLimiter = createAuthRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  code: 'PASSWORD_RESET_RATE_LIMITED',
  error: 'Too many password reset requests. Please try again later.',
});

module.exports = {
  loginLimiter,
  registrationLimiter,
  resendVerificationLimiter,
  forgotPasswordLimiter,
};
