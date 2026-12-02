'use strict';
const { idParam } = require('../../utils/validator');
const CT = ['novel', 'light_novel', 'web_novel', 'manga', 'manhwa', 'manhua', 'comic', 'other'];
const body = {
  title: { type: 'string', required: true, maxLength: 255 }, original_title: { type: 'string', maxLength: 255, nullable: true }, slug: { type: 'string', maxLength: 191 },
  description: { type: 'string', maxLength: 50000, nullable: true }, content_type: { type: 'enum', values: CT }, chapter_format: { type: 'enum', values: ['text', 'image', 'mixed'] },
  cover_url: { type: 'string', maxLength: 500, nullable: true }, background_url: { type: 'string', maxLength: 500, nullable: true }, banner_url: { type: 'string', maxLength: 500, nullable: true },
  language: { type: 'string', maxLength: 8 }, country: { type: 'string', maxLength: 64, nullable: true }, source: { type: 'string', maxLength: 255, nullable: true }, publisher: { type: 'string', maxLength: 191, nullable: true },
  age_rating: { type: 'enum', values: ['all', '13', '16', '18'] }, audience: { type: 'enum', values: ['all', 'male', 'female', 'teen'] },
  status: { type: 'enum', values: ['ongoing', 'completed', 'hiatus', 'dropped'] }, access_type: { type: 'enum', values: ['free', 'paid', 'membership'] },
  is_hidden: { type: 'boolean' }, is_featured: { type: 'boolean' }, is_recommended: { type: 'boolean' }, is_exclusive: { type: 'boolean' },
  copyright_info: { type: 'string', maxLength: 20000, nullable: true }, released_at: { type: 'date', nullable: true },
  authors: { type: 'array', max: 50, items: { type: 'object', props: { author_id: { type: 'integer', required: true, min: 1 }, role: { type: 'enum', values: ['author', 'translator', 'artist', 'publisher'] } } } },
  category_ids: { type: 'array', max: 50, items: { type: 'integer', min: 1 } }, tag_ids: { type: 'array', max: 100, items: { type: 'integer', min: 1 } },
  alt_titles: { type: 'array', max: 30, items: { type: 'string', maxLength: 255 } },
};
module.exports = {
  id: { params: idParam },
  list: {
    query: {
      q: { type: 'string', maxLength: 100 }, content_type: { type: 'enum', values: CT }, status: body.status, publish_status: { type: 'enum', values: ['draft', 'scheduled', 'published', 'unpublished'] },
      access_type: body.access_type, language: body.language, age_rating: body.age_rating, is_featured: { type: 'boolean' }, is_recommended: { type: 'boolean' }, is_exclusive: { type: 'boolean' }, is_hidden: { type: 'boolean' },
      deleted: { type: 'boolean' }, sort: { type: 'string', maxLength: 100 }, page: { type: 'integer' }, limit: { type: 'integer' }
    }
  },
  create: { body },
  update: { params: idParam, body },
  flags: { params: idParam, body: { is_hidden: { type: 'boolean' }, is_featured: { type: 'boolean' }, is_recommended: { type: 'boolean' }, is_exclusive: { type: 'boolean' } } },
  schedule: { params: idParam, body: { publish_at: { type: 'date', required: true } } },
};
