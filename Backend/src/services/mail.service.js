'use strict';
const env = require('../config/env');
const logger = require('../utils/logger');

let transporter = null;
if (env.mail.host) {
  try {
    // nodemailer is optional: `npm i nodemailer` to enable real email delivery.
    // eslint-disable-next-line global-require, import/no-unresolved
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({ host: env.mail.host, port: env.mail.port, secure: env.mail.port === 465, auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined });
  } catch { logger.warn('SMTP_HOST is set but nodemailer is not installed; emails will not be delivered'); }
}

// Returns true when delivered (or safely captured in dev), false otherwise. Never logs tokens in production.
async function send({ to, subject, text, html }) {
  if (transporter) {
    try { await transporter.sendMail({ from: env.mail.from, to, subject, text, html }); return true; } catch (e) { logger.error('mail failed', { to, message: e.message }); return false; }
  }
  if (!env.isProd) logger.info(`[mail:dev] to=${to} subject=${subject}\n${text}`);
  return !env.isProd;
}

const verifyEmail = (to, token) => send({ to, subject: 'Xác minh email', text: `Xác minh email của bạn: ${env.appUrl}/verify-email?token=${token}` });
const resetPassword = (to, token) => send({ to, subject: 'Đặt lại mật khẩu', text: `Đặt lại mật khẩu (hiệu lực 30 phút): ${env.appUrl}/reset-password?token=${token}` });
module.exports = { send, verifyEmail, resetPassword };
