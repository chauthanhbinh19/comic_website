'use strict';
const { idParam } = require('../../utils/validator');
const plan = {
  name: { type: 'string', required: true, maxLength: 128 }, description: { type: 'string', maxLength: 5000, nullable: true }, price: { type: 'integer', required: true, min: 0, max: 100000000 },
  currency: { type: 'string', maxLength: 8 }, duration_days: { type: 'integer', required: true, min: 1, max: 36500 }, billing_cycle: { type: 'enum', values: ['monthly', 'quarterly', 'yearly', 'lifetime', 'custom'] },
  tier_level: { type: 'integer', min: 1, max: 100 }, device_limit: { type: 'integer', min: 1, max: 20 }, free_unlocks_per_cycle: { type: 'integer', min: 0, max: 1000 }, unlock_discount_percent: { type: 'integer', min: 0, max: 100 },
  can_read_exclusive: { type: 'boolean' }, can_read_paid: { type: 'boolean' }, priority_reading: { type: 'boolean' }, trial_days: { type: 'integer', min: 0, max: 90 }, is_active: { type: 'boolean' }, sort_order: { type: 'integer' },
  benefits: { type: 'array', max: 30, items: { type: 'string', maxLength: 255 } },
};
module.exports = {
  quote: { body: { plan_id: { type: 'integer', required: true, min: 1 }, coupon_code: { type: 'string', maxLength: 64 } } },
  subscribe: { body: { plan_id: { type: 'integer', required: true, min: 1 }, coupon_code: { type: 'string', maxLength: 64 } } },
  trial: { body: { plan_id: { type: 'integer', required: true, min: 1 } } },
  autoRenew: { body: { auto_renew: { type: 'boolean', required: true } } },
  paging: { query: { page: { type: 'integer' }, limit: { type: 'integer' } } },
  adminPlans: { query: { q: { type: 'string', maxLength: 100 }, is_active: { type: 'boolean' }, page: { type: 'integer' }, limit: { type: 'integer' } } },
  planCreate: { body: plan },
  planUpdate: { params: idParam, body: plan },
  id: { params: idParam },
  members: { query: { status: { type: 'enum', values: ['pending', 'active', 'expired', 'cancelled', 'paused'] }, plan_id: { type: 'integer' }, expiring_in_days: { type: 'integer', min: 1, max: 365 }, q: { type: 'string', maxLength: 100 }, page: { type: 'integer' }, limit: { type: 'integer' } } },
  gift: { params: { userId: idParam.id }, body: { plan_id: { type: 'integer', required: true, min: 1 }, days: { type: 'integer', min: 1, max: 3650 }, note: { type: 'string', maxLength: 255 } } },
  extend: { params: { userId: idParam.id }, body: { days: { type: 'integer', required: true, min: -365, max: 3650 }, note: { type: 'string', maxLength: 255 } } },
  userId: { params: { userId: idParam.id } },
};
