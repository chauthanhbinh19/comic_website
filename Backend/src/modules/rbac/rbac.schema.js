'use strict';
const { idParam } = require('../../utils/validator');
const perms = { type: 'array', items: { type: 'string', maxLength: 128 }, max: 300 };
module.exports = {
  id: { params: idParam },
  create: {
    body: {
      name: { type: 'string', required: true, minLength: 3, maxLength: 64, pattern: /^[a-z0-9_]+$/, patternMessage: 'Chỉ gồm a-z, 0-9, _' },
      display_name: { type: 'string', required: true, maxLength: 128 }, description: { type: 'string', maxLength: 255 }, level: { type: 'integer', required: true, min: 1, max: 99 }, permissions: { ...perms, required: true }
    }
  },
  update: {
    params: idParam, body: {
      name: { type: 'string', minLength: 3, maxLength: 64, pattern: /^[a-z0-9_]+$/ }, display_name: { type: 'string', maxLength: 128 }, description: { type: 'string', maxLength: 255 },
      level: { type: 'integer', min: 1, max: 99 }, permissions: perms
    }
  },
  staffCreate: { body: { email: { type: 'email', required: true }, password: { type: 'string', required: true, minLength: 10, maxLength: 72 }, display_name: { type: 'string', required: true, maxLength: 128 }, role_id: { type: 'integer', required: true, min: 1 } } },
  staffRole: { params: idParam, body: { role_id: { type: 'integer', required: true, min: 1 } } },
  staffList: { query: { q: { type: 'string', maxLength: 100 }, status: { type: 'enum', values: ['active', 'locked', 'banned'] }, role_id: { type: 'integer' }, page: { type: 'integer' }, limit: { type: 'integer' } } },
};
