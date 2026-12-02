'use strict';
const pub = require('express').Router();
const admin = require('express').Router();
const { CmsPage, Book, Category } = require('../../models');
const { crudService, crudRouter, managed } = require('../../utils/crud');
const settings = require('./settings.service');
const { sanitizeHtml } = require('../../utils/sanitize');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { ok } = require('../../utils/response');
const ApiError = require('../../utils/ApiError');
const cache = require('../../utils/cache');
const env = require('../../config/env');

const pages = crudService(CmsPage, {
  entity: 'cms_page', searchFields: ['title', 'slug'], filterFields: ['type', 'is_published'], slugFrom: 'title', sortFields: ['id', 'title', 'sort_order'], defaultSort: [['sort_order', 'ASC'], ['id', 'ASC']],
  beforeSave: async (p, row, ctx) => { if (p.content !== undefined) p.content = sanitizeHtml(p.content); p.updated_by = ctx.actorId; cache.clear('page:'); }
});
admin.use('/pages', crudRouter(pages, {
  perm: managed('cms'), createSchema: {
    slug: { type: 'string', maxLength: 191 }, title: { type: 'string', required: true, maxLength: 255 }, content: { type: 'string', maxLength: 500000, trim: false },
    type: { type: 'enum', values: ['page', 'policy', 'faq', 'about'] }, seo_title: { type: 'string', maxLength: 255, nullable: true }, seo_description: { type: 'string', maxLength: 500, nullable: true }, is_published: { type: 'boolean' }, sort_order: { type: 'integer' }
  },
  listQuery: { type: { type: 'enum', values: ['page', 'policy', 'faq', 'about'] }, is_published: { type: 'boolean' } }
}));
admin.get('/settings', requirePermission('settings.view'), async (req, res) => ok(res, await settings.adminView()));
// settings values can be any JSON type, so the body is checked structurally here and per-key in the service
admin.put('/settings', requirePermission('settings.manage'), async (req, res) => {
  const items = req.body && req.body.items;
  if (!Array.isArray(items) || !items.length || items.length > 50 || items.some(i => !i || typeof i.key !== 'string')) throw ApiError.validation([{ field: 'items', message: 'items phải là mảng {key, value}' }]);
  ok(res, await settings.update(items, req.ctx));
});

// ---- public ----
pub.get('/settings/public', async (req, res) => ok(res, await settings.publicSettings()));
pub.get('/pages', async (req, res) => ok(res, await cache.remember('page:list', 60_000, () => CmsPage.findAll({ where: { is_published: true }, attributes: ['id', 'slug', 'title', 'type', 'sort_order'], order: [['sort_order', 'ASC']] }))));
pub.get('/pages/:slug', validate({ params: { slug: { type: 'string', required: true, maxLength: 191 } } }), async (req, res) => {
  const page = await cache.remember(`page:${req.valid.params.slug}`, 60_000, () => CmsPage.findOne({ where: { slug: req.valid.params.slug, is_published: true } }));
  if (!page) throw ApiError.notFound('Không tìm thấy trang');
  ok(res, page);
});

// ---- SEO: sitemap & robots ----
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
pub.get('/sitemap.xml', async (req, res) => {
  const body = await cache.remember('sitemap', 3600_000, async () => {
    const [books, cats, cms] = await Promise.all([
      Book.findAll({ where: { publish_status: 'published', is_hidden: false, age_rating: { [require('sequelize').Op.ne]: '18' } }, attributes: ['slug', 'updated_at'], limit: 45000, order: [['id', 'ASC']] }),
      Category.findAll({ where: { is_active: true }, attributes: ['slug'] }), CmsPage.findAll({ where: { is_published: true }, attributes: ['slug', 'updated_at'] })]);
    const u = (loc, lastmod) => `<url><loc>${xml(env.appUrl + loc)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ''}</url>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u('/')}${books.map(b => u(`/books/${b.slug}`, b.updated_at)).join('')}${cats.map(c => u(`/categories/${c.slug}`)).join('')}${cms.map(p => u(`/pages/${p.slug}`, p.updated_at)).join('')}</urlset>`;
  });
  res.type('application/xml').send(body);
});
pub.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /api/\nDisallow: /me\nSitemap: ${env.apiUrl}/api/v1/sitemap.xml\n`));
module.exports = { pub, admin };
