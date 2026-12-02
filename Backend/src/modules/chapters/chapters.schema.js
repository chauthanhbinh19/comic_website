'use strict';
const { idParam } = require('../../utils/validator');
const chapter = {
  number: { type: 'number', required: true, min: 0, max: 999999 }, title: { type: 'string', maxLength: 255, nullable: true }, sort_order: { type: 'integer' },
  access_type: { type: 'enum', values: ['free', 'paid', 'membership'] }, required_tier: { type: 'integer', min: 0, max: 100 }, price: { type: 'integer', min: 0, max: 100000000 },
  content: { type: 'string', maxLength: 2_000_000, trim: false }, content_format: { type: 'enum', values: ['plain', 'html', 'markdown'] }, publish: { type: 'boolean' },
};
module.exports = {
  id: { params: idParam },
  bookId: { params: { bookId: idParam.id } },
  list: {
    params: { bookId: idParam.id }, query: {
      q: { type: 'string', maxLength: 100 }, status: { type: 'enum', values: ['draft', 'scheduled', 'published', 'hidden'] },
      access_type: { type: 'enum', values: ['free', 'paid', 'membership'] }, reported: { type: 'boolean' }, deleted: { type: 'boolean' }, page: { type: 'integer' }, limit: { type: 'integer' }
    }
  },
  create: { params: { bookId: idParam.id }, body: chapter },
  bulk: { params: { bookId: idParam.id }, body: { chapters: { type: 'array', required: true, min: 1, max: 200, items: { type: 'object', props: chapter } } } },
  update: { params: idParam, body: { ...chapter, number: { ...chapter.number, required: false }, note: { type: 'string', maxLength: 255 } } },
  schedule: { params: idParam, body: { publish_at: { type: 'date', required: true } } },
  reorder: { params: { bookId: idParam.id }, body: { items: { type: 'array', required: true, min: 1, max: 1000, items: { type: 'object', props: { id: { type: 'integer', required: true, min: 1 }, sort_order: { type: 'integer', required: true } } } } } },
  imgReorder: { params: idParam, body: { ids: { type: 'array', required: true, min: 1, items: { type: 'integer', min: 1 } } } },
  imgDelete: { params: { id: idParam.id, imageId: idParam.id } },
  version: { params: { id: idParam.id, version: { type: 'integer', required: true, min: 1 } } },
  lock: { params: idParam, body: { hidden: { type: 'boolean', required: true } } },
  reported: { query: { page: { type: 'integer' }, limit: { type: 'integer' } } },
};
