'use strict';
// Authors, categories, tags: standard admin CRUD with domain rules plugged in.
const { Author, Category, Tag, BookAuthor, BookCategory, BookTag, Book } = require('../../models');
const { crudService, crudRouter } = require('../../utils/crud');
const ApiError = require('../../utils/ApiError');
const { Op } = require('sequelize');

const authorSvc = crudService(Author, {
  entity: 'author', searchFields: ['name', 'slug'], filterFields: ['type', 'status', 'is_verified'], slugFrom: 'name', sortFields: ['id', 'name', 'created_at'],
  beforeDelete: async row => { if (await BookAuthor.count({ where: { author_id: row.id } })) throw ApiError.conflict('Tác giả còn tác phẩm, không thể xóa', 'AUTHOR_IN_USE'); },
});
const AUTHOR_TYPES = ['author', 'translator', 'artist', 'publisher', 'group'];
const authorSchema = {
  name: { type: 'string', required: true, maxLength: 191 }, slug: { type: 'string', maxLength: 191 }, type: { type: 'enum', values: AUTHOR_TYPES },
  avatar_url: { type: 'string', maxLength: 500, nullable: true }, bio: { type: 'string', maxLength: 20000, nullable: true }, website: { type: 'string', maxLength: 255, nullable: true },
  is_verified: { type: 'boolean' }, status: { type: 'enum', values: ['active', 'inactive'] }, user_id: { type: 'integer', min: 1, nullable: true }, copyright_info: { type: 'string', maxLength: 20000, nullable: true }
};

const categorySvc = crudService(Category, {
  entity: 'category', searchFields: ['name'], filterFields: ['parent_id', 'is_active'], slugFrom: 'name', sortFields: ['id', 'name', 'sort_order'], defaultSort: [['sort_order', 'ASC'], ['id', 'ASC']],
  beforeSave: async (p, row) => {
    if (p.parent_id) {
      if (row && p.parent_id === row.id) throw ApiError.badRequest('Thể loại không thể là cha của chính nó');
      // prevent cycles: walk up from the proposed parent
      let cur = await Category.findByPk(p.parent_id);
      while (cur) { if (row && cur.parent_id === row.id) throw ApiError.badRequest('Quan hệ cha-con bị vòng'); cur = cur.parent_id ? await Category.findByPk(cur.parent_id) : null; }
    }
  },
  beforeDelete: async row => {
    if (await Category.count({ where: { parent_id: row.id } })) throw ApiError.conflict('Còn thể loại con', 'CATEGORY_HAS_CHILDREN');
    if (await BookCategory.count({ where: { category_id: row.id } })) throw ApiError.conflict('Còn truyện thuộc thể loại này', 'CATEGORY_IN_USE');
  },
});
const categorySchema = {
  name: { type: 'string', required: true, maxLength: 128 }, slug: { type: 'string', maxLength: 160 }, description: { type: 'string', maxLength: 5000, nullable: true },
  parent_id: { type: 'integer', min: 1, nullable: true }, sort_order: { type: 'integer' }, is_active: { type: 'boolean' }
};

const tagSvc = crudService(Tag, {
  entity: 'tag', searchFields: ['name', 'slug'], slugFrom: 'name', sortFields: ['id', 'name', 'usage_count'],
  beforeDelete: async row => { if (await BookTag.count({ where: { tag_id: row.id } })) throw ApiError.conflict('Tag đang được sử dụng', 'TAG_IN_USE'); },
});
const tagSchema = { name: { type: 'string', required: true, maxLength: 128 }, slug: { type: 'string', maxLength: 160 } };

// public helpers
async function categoryTree() {
  const rows = await Category.findAll({ where: { is_active: true }, order: [['sort_order', 'ASC'], ['name', 'ASC']], raw: true });
  const map = new Map(rows.map(r => [r.id, { ...r, children: [] }]));
  const roots = [];
  for (const r of map.values()) (r.parent_id && map.has(r.parent_id) ? map.get(r.parent_id).children : roots).push(r);
  return roots;
}
const popularTags = (limit = 50) => Tag.findAll({ order: [['usage_count', 'DESC']], limit });
async function recountTagUsage(tagIds) {
  for (const id of tagIds) await Tag.update({ usage_count: await BookTag.count({ where: { tag_id: id } }) }, { where: { id } });
}
void Book; void Op;

module.exports = {
  authorSvc, categorySvc, tagSvc, categoryTree, popularTags, recountTagUsage,
  authorRouter: crudRouter(authorSvc, { perm: 'author', createSchema: authorSchema, listQuery: { type: { type: 'enum', values: AUTHOR_TYPES }, status: { type: 'enum', values: ['active', 'inactive'] }, is_verified: { type: 'boolean' } } }),
  categoryRouter: crudRouter(categorySvc, { perm: 'category', createSchema: categorySchema, listQuery: { parent_id: { type: 'integer' }, is_active: { type: 'boolean' } } }),
  tagRouter: crudRouter(tagSvc, { perm: 'tag', createSchema: tagSchema, restore: false }),
};
