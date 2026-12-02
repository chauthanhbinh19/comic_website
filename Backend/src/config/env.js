'use strict';
require('dotenv').config();

const isTest = process.env.NODE_ENV === 'test';
const isProd = process.env.NODE_ENV === 'production';

function need(key, fallback) {
  const v = process.env[key];
  if (v !== undefined && v !== '') return v;
  if (fallback !== undefined) return fallback;
  if (isTest) return `test-${key}`;
  throw new Error(`Missing required environment variable: ${key}`);
}
const num = (k, d) => (process.env[k] ? Number(process.env[k]) : d);
const bool = (k, d) => (process.env[k] === undefined ? d : process.env[k] === 'true');

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isTest,
  port: num('PORT', 3000),
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  apiUrl: process.env.API_URL || 'http://localhost:3000',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map(s => s.trim()),
  trustProxy: bool('TRUST_PROXY', false),
  jwt: {
    accessSecret: need('JWT_ACCESS_SECRET'),
    accessTtl: process.env.JWT_ACCESS_TTL || '15m',
    refreshTtlDays: num('JWT_REFRESH_TTL_DAYS', 30),
  },
  auth: {
    bcryptRounds: num('BCRYPT_ROUNDS', 12),
    requireEmailVerification: bool('REQUIRE_EMAIL_VERIFICATION', false),
    maxLoginAttempts: num('MAX_LOGIN_ATTEMPTS', 5),
    loginWindowMinutes: num('LOGIN_WINDOW_MINUTES', 15),
    defaultDeviceLimit: num('DEFAULT_DEVICE_LIMIT', 3),
    cookieSecure: bool('COOKIE_SECURE', isProd),
  },
  google: { clientId: process.env.GOOGLE_CLIENT_ID || '' },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'reading-platform',
  },
  upload: { maxImageMb: num('UPLOAD_MAX_IMAGE_MB', 10), maxFiles: num('UPLOAD_MAX_FILES', 100) },
  payment: {
    expireMinutes: num('PAYMENT_EXPIRE_MINUTES', 30),
    vnpay: {
      tmnCode: process.env.VNPAY_TMN_CODE || '',
      hashSecret: process.env.VNPAY_HASH_SECRET || '',
      url: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
      returnUrl: process.env.VNPAY_RETURN_URL || `${process.env.APP_URL || 'http://localhost:5173'}/payment/result`,
    },
    momo: {
      partnerCode: process.env.MOMO_PARTNER_CODE || '',
      accessKey: process.env.MOMO_ACCESS_KEY || '',
      secretKey: process.env.MOMO_SECRET_KEY || '',
      endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
      returnUrl: process.env.MOMO_RETURN_URL || `${process.env.APP_URL || 'http://localhost:5173'}/payment/result`,
      ipnUrl: process.env.MOMO_IPN_URL || `${process.env.API_URL || 'http://localhost:3000'}/api/v1/webhooks/momo`,
    },
  },
  mail: {
    from: process.env.MAIL_FROM || 'no-reply@example.com',
    host: process.env.SMTP_HOST || '',
    port: num('SMTP_PORT', 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  jobs: { enabled: bool('JOBS_ENABLED', !isTest) },
  viewDedupeMinutes: num('VIEW_DEDUPE_MINUTES', 30),
};
