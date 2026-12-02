'use strict';
const env = require('./config/env');
const express = require('express');
const cors = require('cors');
const requestContext = require('./middlewares/requestContext');
const { metrics } = require('./middlewares/metrics');
const { rateLimit } = require('./middlewares/rateLimit');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const api = require('./routes');
const { buildSpec } = require('./docs/recorder');
const logger = require('./utils/logger');

const app = express();
if (env.trustProxy) app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(requestContext);
app.use(metrics);
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)),
  credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id'], maxAge: 600,
}));
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(rateLimit({ windowMs: 60_000, max: 300 }));

app.use('/api/v1', api);

// OpenAPI generated from the registered routes + Swagger UI
let spec;
app.get('/api/v1/docs.json', (req, res) => { spec = spec || buildSpec(api, { title: 'Reading Platform API', version: '1.0.0', basePath: '/api/v1' }); res.json(spec); });
app.get('/api/v1/docs', (req, res) => {
  res.type('html').send(`<!doctype html><html><head><meta charset="utf-8"><title>API Docs</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css"></head>
<body><div id="ui"></div><script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/api/v1/docs.json',dom_id:'#ui'})</script></body></html>`);
});

app.use(notFound);
app.use(errorHandler);

async function start() {
  const { sequelize } = require('./models');
  await sequelize.authenticate();
  const server = app.listen(env.port, () => logger.info(`API listening on :${env.port} (${env.nodeEnv})`));
  if (env.jobs.enabled) require('./jobs/scheduler').start();
  const shutdown = sig => {
    logger.info(`${sig} received, shutting down`);
    server.close(async () => { try { require('./jobs/scheduler').stop(); await sequelize.close(); } finally { process.exit(0); } });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', e => logger.error('unhandledRejection', { message: e && e.message }));
}
if (require.main === module) start().catch(e => { console.error('Failed to start:', e.message); process.exit(1); });

module.exports = app;
