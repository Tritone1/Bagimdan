const nodemailer = require('nodemailer');

const escapeHtml = (value) => String(value || '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const emailUser = process.env.EMAIL_USER?.trim();
const emailPassword = process.env.EMAIL_PASS?.trim();
const emailConfigured = Boolean(
  process.env.EMAIL_HOST?.trim() &&
  emailUser &&
  emailPassword &&
  !/example\.com|placeholder|your_|dummy/i.test(emailUser) &&
  !/placeholder|your_|dummy|change-me/i.test(emailPassword)
);

const transporter = emailConfigured
  ? nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587', 10),
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: emailUser,
        pass: emailPassword,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    })
  : null;

/**
 * Send an email
 * @param {string} to - recipient email
 * @param {string} subject
 * @param {string} html
 */
const sendEmail = async (to, subject, html) => {
  if (!transporter) {
    if (process.env.NODE_ENV !== 'test') {
      console.warn(`Email skipped because SMTP is not configured: ${subject}`);
    }
    return { skipped: true };
  }
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Bagimdan <noreply@bagimdan.az>',
    to,
    subject,
    html,
  });
  return info;
};

const emailTemplates = {
  welcome: (name) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#2d7a2d">Welcome to Bagimdan, ${name}! 🌾</h2>
      <p>Thank you for joining Bagimdan — your direct connection to local farmers.</p>
      <p>Start exploring fresh farm products at <a href="${process.env.FRONTEND_URL}">bagimdan.az</a></p>
    </div>
  `,
  orderConfirmed: (orderNumber, total) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#2d7a2d">Order Confirmed ✅</h2>
      <p>Your order <strong>#${orderNumber}</strong> has been confirmed.</p>
      <p>Total: <strong>₼${total}</strong></p>
      <p>You'll receive updates as your order is prepared and shipped.</p>
    </div>
  `,
  orderStatusUpdate: (orderNumber, status) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#2d7a2d">Order Update</h2>
      <p>Your order <strong>#${orderNumber}</strong> status has been updated to: <strong>${status}</strong></p>
    </div>
  `,
  farmerApproved: (farmName) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#2d7a2d">Your Farm is Approved! 🎉</h2>
      <p><strong>${farmName}</strong> has been verified and approved on Bagimdan.</p>
      <p>You can now start listing your products.</p>
    </div>
  `,
  passwordReset: (resetUrl) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#2d7a2d">Password Reset Request</h2>
      <p>Click the link below to reset your password. This link expires in 1 hour.</p>
      <a href="${resetUrl}" style="background:#2d7a2d;color:white;padding:12px 24px;text-decoration:none;border-radius:4px;display:inline-block;margin:16px 0">Reset Password</a>
      <p style="color:#666;font-size:12px">If you didn't request this, please ignore this email.</p>
    </div>
  `,
  verifySellerEmail: (name, verificationUrl) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1f2937">
      <h2 style="color:#245c35">Verify your Bağımdan seller email</h2>
      <p>Hello ${escapeHtml(name)},</p>
      <p>Confirm this email address before signing in to your seller account or publishing advertisements.</p>
      <a href="${escapeHtml(verificationUrl)}"
         style="background:#245c35;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin:16px 0">
        Verify seller email
      </a>
      <p>This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>
      <p style="color:#6b7280;font-size:12px;word-break:break-all">
        If the button does not work, copy this link: ${escapeHtml(verificationUrl)}
      </p>
    </div>
  `,
  backInStock: (productName, productUrl) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#2d7a2d">Good news! ${productName} is back in stock 🌱</h2>
      <p>The product you were waiting for is now available.</p>
      <a href="${productUrl}" style="background:#2d7a2d;color:white;padding:12px 24px;text-decoration:none;border-radius:4px;display:inline-block;margin:16px 0">Buy Now</a>
    </div>
  `,
};

module.exports = { sendEmail, emailTemplates, emailConfigured };
