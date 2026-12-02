'use strict';
// Coupons (user validation + admin CRUD), promotions, banners, banned keywords.
const me = require('express').Router();
const admin = require('express').Router();
const { Coupon, Promotion, Banner, BannedKeyword, CouponRedemption } = require('../../models');
const { crudService, crudRouter, managed } = require('../../utils/crud');
const couponSvc = require('../../services/coupon.service');
const membership = require('../membership/membership.service');
const { validate } = require('../../utils/validator');
const { ok } = require('../../utils/response');
const ApiError = require('../../utils/ApiError');
const cache = require('../../utils/cache');
const { requirePermission } = require('../../middlewares/auth');

// user: check a coupon before paying
me.post('/validate', validate({
  body: {
    code: { type: 'string', required: true, maxLength: 64 }, applies_to: { type: 'enum', values: ['membership', 'topup', 'chapter'], required: true },
    amount: { type: 'integer', min: 0 }, plan_id: { type: 'integer', min: 1 }
  }
}), async (req, res) => {
  let { amount } = req.valid.body;
  if (req.valid.body.applies_to === 'membership') {
    if (!req.valid.body.plan_id) throw ApiError.validation([{ field: 'plan_id', message: 'Bắt buộc' }]);
    const q = await membership.quote(req.user.id, req.valid.body.plan_id, req.valid.body.code);
    return ok(res, { code: req.valid.body.code.toUpperCase(), discount: q.discount, total: q.total });
  }
  if (!amount) throw ApiError.validation([{ field: 'amount', message: 'Bắt buộc' }]);
  const { coupon, discount } = await couponSvc.validate({ code: req.valid.body.code, userId: req.user.id, appliesTo: req.valid.body.applies_to, amount });
  return ok(res, { code: coupon.code, discount, total: amount - discount });
});

const couponCreate = {
  code: { type: 'string', required: true, minLength: 3, maxLength: 64, pattern: /^[A-Za-z0-9_-]+$/ }, name: { type: 'string', maxLength: 191 }, type: { type: 'enum', values: ['percent', 'fixed'], required: true },
  value: { type: 'integer', required: true, min: 1 }, max_discount: { type: 'integer', min: 1, nullable: true }, min_amount: { type: 'integer', min: 0 }, applies_to: { type: 'enum', values: ['all', 'membership', 'topup', 'chapter'] },
  usage_limit: { type: 'integer', min: 1, nullable: true }, per_user_limit: { type: 'integer', min: 1 }, starts_at: { type: 'date', nullable: true }, ends_at: { type: 'date', nullable: true }, is_active: { type: 'boolean' }
};
const coupons = crudService(Coupon, {
  entity: 'coupon', searchFields: ['code', 'name'], filterFields: ['is_active', 'applies_to'], sortFields: ['id', 'code', 'used_count', 'ends_at'],
  beforeSave: async (p, row, ctx) => {
    if (p.code) p.code = p.code.toUpperCase();
    if ((p.type || row?.type) === 'percent' && (p.value ?? row?.value) > 100) throw ApiError.badRequest('Phần trăm tối đa 100');
    if (p.starts_at && p.ends_at && p.ends_at <= p.starts_at) throw ApiError.badRequest('Ngày kết thúc phải sau ngày bắt đầu');
    if (!row) p.created_by = ctx.actorId;
  },
  beforeDelete: async row => { if (await CouponRedemption.count({ where: { coupon_id: row.id } })) throw ApiError.conflict('Mã đã được sử dụng, hãy tắt thay vì xóa', 'COUPON_USED'); }
});
admin.use('/coupons', crudRouter(coupons, { perm: managed('coupon'), createSchema: couponCreate, listQuery: { is_active: { type: 'boolean' }, applies_to: { type: 'enum', values: ['all', 'membership', 'topup', 'chapter'] } } }));

const promoSchema = {
  name: { type: 'string', required: true, maxLength: 191 }, type: { type: 'enum', values: ['flash_sale', 'event', 'topup_bonus'], required: true }, description: { type: 'string', maxLength: 5000, nullable: true },
  discount_percent: { type: 'integer', min: 0, max: 100 }, bonus_percent: { type: 'integer', min: 0, max: 200 }, starts_at: { type: 'date', required: true }, ends_at: { type: 'date', required: true }, is_active: { type: 'boolean' }
};
const promos = crudService(Promotion, { entity: 'promotion', searchFields: ['name'], filterFields: ['type', 'is_active'], beforeSave: async (p, row) => { if ((p.ends_at || row?.ends_at) <= (p.starts_at || row?.starts_at)) throw ApiError.badRequest('Ngày kết thúc phải sau ngày bắt đầu'); cache.clear('home'); } });
admin.use('/promotions', crudRouter(promos, { perm: managed('promotion'), createSchema: promoSchema, listQuery: { type: { type: 'enum', values: ['flash_sale', 'event', 'topup_bonus'] }, is_active: { type: 'boolean' } } }));

const bannerSchema = {
  title: { type: 'string', required: true, maxLength: 191 }, image_url: { type: 'string', required: true, maxLength: 500 }, link_url: { type: 'string', maxLength: 500, nullable: true },
  placement: { type: 'enum', values: ['home_hero', 'home_popup', 'sidebar', 'reader'], required: true }, audience: { type: 'enum', values: ['all', 'guest', 'free', 'member'] }, starts_at: { type: 'date', nullable: true }, ends_at: { type: 'date', nullable: true },
  impression_limit: { type: 'integer', min: 1, nullable: true }, click_limit: { type: 'integer', min: 1, nullable: true }, sort_order: { type: 'integer' }, is_active: { type: 'boolean' }
};
const banners = crudService(Banner, { entity: 'banner', searchFields: ['title'], filterFields: ['placement', 'is_active'], sortFields: ['id', 'sort_order', 'impressions', 'clicks'], defaultSort: [['sort_order', 'ASC'], ['id', 'DESC']] });
admin.use('/banners', crudRouter(banners, { perm: managed('promotion'), createSchema: bannerSchema, listQuery: { placement: { type: 'enum', values: ['home_hero', 'home_popup', 'sidebar', 'reader'] }, is_active: { type: 'boolean' } } }));
// campaign performance
admin.get('/banners/:id/stats', requirePermission('promotion.view'), validate({ params: { id: { type: 'integer', required: true } } }), async (req, res) => {
  const b = await Banner.findByPk(req.valid.params.id, { paranoid: false });
  if (!b) throw ApiError.notFound();
  ok(res, { id: b.id, impressions: Number(b.impressions), clicks: Number(b.clicks), ctr: Number(b.impressions) ? Number((Number(b.clicks) / Number(b.impressions)).toFixed(4)) : 0 });
});

const keywords = crudService(BannedKeyword, { entity: 'banned_keyword', searchFields: ['keyword'], filterFields: ['action', 'is_active'], beforeSave: async p => { if (p.keyword) p.keyword = p.keyword.toLowerCase(); cache.clear('banned-keywords'); } });
admin.use('/banned-keywords', crudRouter(keywords, { perm: managed('moderation', 'moderation.handle'), createSchema: { keyword: { type: 'string', required: true, minLength: 2, maxLength: 191 }, action: { type: 'enum', values: ['block', 'flag', 'mask'] }, is_active: { type: 'boolean' } }, restore: false }));
module.exports = { me, admin };
