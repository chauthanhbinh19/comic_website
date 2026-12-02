'use strict';
const password = { type: 'string', required: true, minLength: 8, maxLength: 72, pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/, patternMessage: 'Mật khẩu cần có cả chữ và số' };
module.exports = {
  register: {
    body: {
      email: { type: 'email', required: true, maxLength: 191 }, password,
      display_name: { type: 'string', maxLength: 128 }, username: { type: 'string', minLength: 3, maxLength: 64, pattern: /^[a-zA-Z0-9_.]+$/, patternMessage: 'Chỉ gồm chữ, số, _ và .' }
    }
  },
  login: { body: { identifier: { type: 'string', required: true, maxLength: 191 }, password: { type: 'string', required: true, maxLength: 72 }, device_name: { type: 'string', maxLength: 128 } } },
  google: { body: { id_token: { type: 'string', required: true }, device_name: { type: 'string', maxLength: 128 } } },
  refresh: { body: { refresh_token: { type: 'string' } } },
  email: { body: { email: { type: 'email', required: true } } },
  token: { body: { token: { type: 'string', required: true, maxLength: 200 } } },
  reset: { body: { token: { type: 'string', required: true, maxLength: 200 }, password } },
  change: { body: { current_password: { type: 'string', required: true }, new_password: { ...password } } },
};
