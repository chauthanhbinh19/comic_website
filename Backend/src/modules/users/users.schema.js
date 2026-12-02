'use strict';
const { idParam } = require('../../utils/validator');
const STATUS = ['pending', 'active', 'locked', 'banned'];
module.exports = {
  updateProfile: {
    body: {
      display_name: { type: 'string', minLength: 1, maxLength: 128 }, username: { type: 'string', minLength: 3, maxLength: 64, pattern: /^[a-zA-Z0-9_.]+$/ },
      phone: { type: 'string', maxLength: 32, pattern: /^\+?[0-9 ]{8,20}$/, nullable: true }, birthdate: { type: 'date', nullable: true },
      privacy_settings: { type: 'string', maxLength: 2000 }
    }
  },
  deleteAccount: { body: { password: { type: 'string', maxLength: 72 } } },
  adminList: {
    query: {
      q: { type: 'string', maxLength: 100 }, status: { type: 'enum', values: STATUS }, role_id: { type: 'integer', min: 1 },
      from: { type: 'date' }, to: { type: 'date' }, deleted: { type: 'boolean' }, page: { type: 'integer' }, limit: { type: 'integer' }
    }
  },
  id: { params: idParam },
  adminUpdate: {
    params: idParam, body: {
      display_name: { type: 'string', maxLength: 128 }, email: { type: 'email' }, phone: { type: 'string', maxLength: 32, nullable: true },
      username: { type: 'string', minLength: 3, maxLength: 64, nullable: true }, email_verified: { type: 'boolean' }, birthdate: { type: 'date', nullable: true }
    }
  },
  status: { params: idParam, body: { status: { type: 'enum', values: ['active', 'locked', 'banned'], required: true }, reason: { type: 'string', maxLength: 255 }, until: { type: 'date' } } },
  note: { params: idParam, body: { note: { type: 'string', required: true, maxLength: 5000 } } },
  tab: { params: { id: idParam.id, tab: { type: 'string', required: true } }, query: { page: { type: 'integer' }, limit: { type: 'integer' } } },
};
