'use strict';
// Records every route registered on express Routers (method, path, permissions, validation schemas)
// so the OpenAPI spec is generated from the real code instead of a hand-written copy. Must be required BEFORE route modules.
const express = require('express');

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const original = express.Router;

function instrument(router) {
  router.__docs = [];
  router.__auth = false;
  for (const m of METHODS) {
    const orig = router[m].bind(router);
    router[m] = (path, ...handlers) => {
      if (typeof path === 'string') router.__docs.push({ type: 'route', method: m, path, handlers: handlers.flat(), auth: router.__auth });
      return orig(path, ...handlers);
    };
  }
  const use = router.use.bind(router);
  router.use = (...args) => {
    const path = typeof args[0] === 'string' ? args[0] : '';
    const fns = (typeof args[0] === 'string' ? args.slice(1) : args).flat();
    for (const f of fns) {
      if (f && f.__docs) router.__docs.push({ type: 'mount', path, router: f, auth: router.__auth });
      else if (f && f.authRequired) router.__auth = true;
    }
    return use(...args);
  };
  return router;
}
express.Router = function Router(...a) { return instrument(original(...a)); };
Object.assign(express.Router, original);

// ---------- spec building ----------
const jsType = s => ({ string: 'string', email: 'string', integer: 'integer', number: 'number', boolean: 'boolean', date: 'string', enum: 'string', array: 'array', object: 'object' })[s.type] || 'string';
function toSchema(spec) {
  const o = { type: jsType(spec) };
  if (spec.type === 'email') o.format = 'email';
  if (spec.type === 'date') o.format = 'date-time';
  if (spec.type === 'enum') o.enum = spec.values;
  if (spec.minLength !== undefined) o.minLength = spec.minLength;
  if (spec.maxLength !== undefined) o.maxLength = spec.maxLength;
  if (spec.min !== undefined) o[spec.type === 'array' ? 'minItems' : 'minimum'] = spec.min;
  if (spec.max !== undefined) o[spec.type === 'array' ? 'maxItems' : 'maximum'] = spec.max;
  if (spec.nullable) o.nullable = true;
  if (spec.type === 'array') o.items = spec.items ? toSchema(spec.items) : {};
  if (spec.type === 'object' && spec.props) Object.assign(o, objectSchema(spec.props));
  return o;
}
function objectSchema(props) {
  const required = Object.entries(props).filter(([, s]) => s.required).map(([k]) => k);
  return { type: 'object', properties: Object.fromEntries(Object.entries(props).map(([k, s]) => [k, toSchema(s)])), ...(required.length ? { required } : {}) };
}
const FAIL = { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } };

function walk(router, prefix, authInherited, out) {
  for (const d of router.__docs) {
    if (d.type === 'mount') { walk(d.router, `${prefix}${d.path}`, authInherited || d.auth, out); continue; }
    const full = `${prefix}${d.path === '/' ? '' : d.path}` || '/';
    const meta = { permissions: [], schemas: {}, auth: authInherited || d.auth };
    for (const h of d.handlers) { if (h && h.permissions) meta.permissions.push(...h.permissions); if (h && h.authRequired) meta.auth = true; if (h && h.schemas) meta.schemas = { ...meta.schemas, ...h.schemas }; }
    out.push({ method: d.method, path: full, ...meta });
  }
}
function buildSpec(root, { title, version, basePath }) {
  const routes = [];
  walk(root, '', false, routes);
  const paths = {};
  for (const r of routes) {
    const oaPath = r.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    const parameters = [];
    for (const [k, s] of Object.entries(r.schemas.params || {})) parameters.push({ name: k, in: 'path', required: true, schema: toSchema(s) });
    for (const [k, s] of Object.entries(r.schemas.query || {})) parameters.push({ name: k, in: 'query', required: Boolean(s.required), schema: toSchema(s) });
    const tag = oaPath.split('/').filter(Boolean)[0] === 'admin' ? `admin/${oaPath.split('/').filter(Boolean)[1] || ''}` : oaPath.split('/').filter(Boolean)[0] || 'root';
    const op = { tags: [tag], summary: `${r.method.toUpperCase()} ${oaPath}`, parameters,
      ...(r.permissions.length ? { description: `Permission (any of): ${[...new Set(r.permissions)].join(', ')}` } : {}),
      ...(r.auth ? { security: [{ bearerAuth: [] }] } : {}),
      responses: { 200: { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/Success' } } } }, 400: FAIL, 401: FAIL, 403: FAIL, 404: FAIL, 422: FAIL } };
    if (r.schemas.body) op.requestBody = { required: true, content: { 'application/json': { schema: objectSchema(r.schemas.body) } } };
    (paths[oaPath] ||= {})[r.method] = op;
  }
  return {
    openapi: '3.0.3', info: { title, version, description: 'Generated from the registered routes. Response envelope: {success, data, meta} / {success:false, error:{code,message,details,request_id}}.' },
    servers: [{ url: basePath }], paths,
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: { Success: { type: 'object', properties: { success: { type: 'boolean', example: true }, data: {}, meta: { type: 'object' } } },
        Error: { type: 'object', properties: { success: { type: 'boolean', example: false }, error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: {}, request_id: { type: 'string' } } } } } } },
  };
}
module.exports = { buildSpec, routesOf: root => { const o = []; walk(root, '', false, o); return o; } };
