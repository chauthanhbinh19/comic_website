'use strict';
// Small dependency-free schema validator.
// field spec: { type, required, nullable, default, min, max, minLength, maxLength, pattern, values, items, trim, props, csv }
const ApiError = require('./ApiError');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function coerce(spec, raw, path, errors) {
  let v = raw;
  switch (spec.type) {
    case 'string':
    case 'email': {
      if (typeof v !== 'string') { errors.push({ field: path, message: 'Phải là chuỗi' }); return undefined; }
      if (spec.trim !== false) v = v.trim();
      if (spec.type === 'email') { v = v.toLowerCase(); if (!EMAIL.test(v)) errors.push({ field: path, message: 'Email không hợp lệ' }); }
      if (spec.minLength !== undefined && v.length < spec.minLength) errors.push({ field: path, message: `Tối thiểu ${spec.minLength} ký tự` });
      if (spec.maxLength !== undefined && v.length > spec.maxLength) errors.push({ field: path, message: `Tối đa ${spec.maxLength} ký tự` });
      if (spec.pattern && !spec.pattern.test(v)) errors.push({ field: path, message: spec.patternMessage || 'Sai định dạng' });
      return v;
    }
    case 'integer':
    case 'number': {
      if (typeof v === 'string' && v.trim() !== '') v = Number(v);
      if (typeof v !== 'number' || !Number.isFinite(v)) { errors.push({ field: path, message: 'Phải là số' }); return undefined; }
      if (spec.type === 'integer' && !Number.isInteger(v)) errors.push({ field: path, message: 'Phải là số nguyên' });
      if (spec.min !== undefined && v < spec.min) errors.push({ field: path, message: `Tối thiểu ${spec.min}` });
      if (spec.max !== undefined && v > spec.max) errors.push({ field: path, message: `Tối đa ${spec.max}` });
      return v;
    }
    case 'boolean': {
      if (v === 'true' || v === '1' || v === 1) return true;
      if (v === 'false' || v === '0' || v === 0) return false;
      if (typeof v !== 'boolean') { errors.push({ field: path, message: 'Phải là true/false' }); return undefined; }
      return v;
    }
    case 'date': {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) { errors.push({ field: path, message: 'Ngày giờ không hợp lệ' }); return undefined; }
      return d;
    }
    case 'enum': {
      if (!spec.values.includes(v)) { errors.push({ field: path, message: `Phải là một trong: ${spec.values.join(', ')}` }); return undefined; }
      return v;
    }
    case 'array': {
      if (typeof v === 'string' && spec.csv) v = v.split(',').map(s => s.trim()).filter(Boolean);
      if (!Array.isArray(v)) { errors.push({ field: path, message: 'Phải là mảng' }); return undefined; }
      if (spec.max !== undefined && v.length > spec.max) errors.push({ field: path, message: `Tối đa ${spec.max} phần tử` });
      if (spec.min !== undefined && v.length < spec.min) errors.push({ field: path, message: `Tối thiểu ${spec.min} phần tử` });
      return spec.items ? v.map((x, i) => coerce(spec.items, x, `${path}[${i}]`, errors)) : v;
    }
    case 'object': {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) { errors.push({ field: path, message: 'Phải là object' }); return undefined; }
      return spec.props ? validateObject(spec.props, v, { path, errors }) : v;
    }
    default: throw new Error(`Unknown validator type ${spec.type}`);
  }
}

function validateObject(schema, data = {}, { partial = false, path = '', errors = [] } = {}) {
  const out = {};
  for (const [key, spec] of Object.entries(schema)) {
    const p = path ? `${path}.${key}` : key;
    const raw = data[key];
    if (raw === undefined || raw === '') {
      if (spec.default !== undefined && !partial) out[key] = typeof spec.default === 'function' ? spec.default() : spec.default;
      else if (spec.required && !partial) errors.push({ field: p, message: 'Bắt buộc' });
      continue;
    }
    if (raw === null) {
      if (spec.nullable) out[key] = null;
      else errors.push({ field: p, message: 'Không được null' });
      continue;
    }
    const v = coerce(spec, raw, p, errors);
    if (v !== undefined) out[key] = v;
  }
  if (!path && errors.length) throw ApiError.validation(errors);
  return out;
}

// Validated values land in req.valid.{params,query,body} (Express 5: req.query is read-only).
const validate = (schemas = {}, opts = {}) => Object.assign((req, res, next) => {
  const errors = [];
  req.valid = req.valid || {};
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    try { req.valid[part] = validateObject(schemas[part], req[part] || {}, opts); } catch (e) {
      if (e.code === 'VALIDATION_ERROR') errors.push(...e.details.map(d => ({ ...d, in: part }))); else throw e;
    }
  }
  if (errors.length) throw ApiError.validation(errors);
  next();
}, { schemas });

const idParam = { id: { type: 'integer', required: true, min: 1 } };
module.exports = { validate, validateObject, idParam };
