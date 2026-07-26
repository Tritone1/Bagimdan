const { sendEmail, emailTemplates } = require('../config/email');

const esc = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));

const frame = (title, content) => `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
    <h2 style="color:#2d7a2d">${esc(title)}</h2>
    ${content}
  </div>`;

async function sendOrderConfirmation(email, orderNumber, totalAmount) {
  return sendEmail(email, `Order confirmed - ${orderNumber}`, emailTemplates.orderConfirmed(orderNumber, totalAmount));
}

async function sendOrderStatusUpdate(email, orderNumber, status) {
  return sendEmail(email, `Order update - ${orderNumber}`, emailTemplates.orderStatusUpdate(orderNumber, status));
}

async function sendPasswordResetEmail(email, firstName, resetToken) {
  const url = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${encodeURIComponent(resetToken)}`;
  return sendEmail(email, 'Reset your Bagimdan password', emailTemplates.passwordReset(url));
}

async function sendReturnNotification(email, firstName, rmaNumber, orderNumber, reason) {
  return sendEmail(
    email,
    `Return request received - ${rmaNumber}`,
    frame('Return request received', `<p>Hello ${esc(firstName)},</p><p>We received your return request for order <strong>${esc(orderNumber)}</strong>.</p><p>Reason: ${esc(reason)}</p>`)
  );
}

async function sendReturnApprovedEmail(email, firstName, rmaNumber, orderNumber) {
  return sendEmail(
    email,
    `Return approved - ${rmaNumber}`,
    frame('Return approved', `<p>Hello ${esc(firstName)},</p><p>Your return for order <strong>${esc(orderNumber)}</strong> has been approved.</p>`)
  );
}

async function sendWelcomeEmail(email, firstName) {
  return sendEmail(email, 'Welcome to Bagimdan', emailTemplates.welcome(firstName));
}

async function sendLowStockAlert(email, productName, sku, currentStock, threshold) {
  return sendEmail(
    email,
    `Low stock: ${productName}`,
    frame('Low stock alert', `<p>${esc(productName)} (${esc(sku || 'no SKU')}) has ${esc(currentStock)} units left. Threshold: ${esc(threshold)}.</p>`)
  );
}

async function sendReviewRejectionEmail(email, reviewTitle, productName, reason) {
  return sendEmail(
    email,
    `Review update - ${productName}`,
    frame('Review needs changes', `<p>Your review “${esc(reviewTitle || 'Untitled')}” was not approved.</p><p>Reason: ${esc(reason)}</p>`)
  );
}

async function sendBackInStockEmail(email, firstName, productName, productId) {
  const productUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/en/products/${encodeURIComponent(productId)}`;
  return sendEmail(email, `${productName} is back in stock`, emailTemplates.backInStock(productName, productUrl));
}

async function sendGiftCardEmail(email, recipientName, senderName, giftCardCode, amount, message = '') {
  return sendEmail(
    email,
    `You received a Bagimdan gift card`,
    frame('A gift for you', `<p>Hello ${esc(recipientName)},</p><p>${esc(senderName || 'Someone')} sent you a <strong>₼${esc(amount)}</strong> gift card.</p><p>Code: <strong>${esc(giftCardCode)}</strong></p>${message ? `<p>${esc(message)}</p>` : ''}`)
  );
}

module.exports = {
  sendOrderConfirmation,
  sendOrderStatusUpdate,
  sendPasswordResetEmail,
  sendReturnNotification,
  sendReturnApprovedEmail,
  sendWelcomeEmail,
  sendLowStockAlert,
  sendReviewRejectionEmail,
  sendBackInStockEmail,
  sendGiftCardEmail,
};
