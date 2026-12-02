'use strict';
const { idParam } = require('../../utils/validator');
const page = { page: { type: 'integer' }, limit: { type: 'integer' } };
const CT = ['novel', 'light_novel', 'web_novel', 'manga', 'manhwa', 'manhua', 'comic', 'other'];
module.exports = {
  search: {
    query: {
      q: { type: 'string', maxLength: 100 }, category_ids: { type: 'array', csv: true, max: 20, items: { type: 'integer' } }, tag_ids: { type: 'array', csv: true, max: 20, items: { type: 'integer' } },
      author_id: { type: 'integer' }, content_type: { type: 'enum', values: CT }, status: { type: 'enum', values: ['ongoing', 'completed', 'hiatus', 'dropped'] }, language: { type: 'string', maxLength: 8 },
      age_rating: { type: 'enum', values: ['all', '13', '16', '18'] }, access_type: { type: 'enum', values: ['free', 'paid', 'membership'] }, free: { type: 'boolean' }, is_exclusive: { type: 'boolean' },
      min_chapters: { type: 'integer', min: 0 }, sort: { type: 'enum', values: ['views', 'rating', 'updated', 'released', 'chapters', 'title', 'favorites'] }, ...page
    }
  },
  suggest: { query: { q: { type: 'string', required: true, minLength: 1, maxLength: 100 } } },
  slug: { params: { slug: { type: 'string', required: true, maxLength: 191 } } },
  chapters: { params: { slug: { type: 'string', required: true, maxLength: 191 } }, query: { order: { type: 'enum', values: ['asc', 'desc'] }, ...page } },
  read: { params: { slug: { type: 'string', required: true, maxLength: 191 }, number: { type: 'number', required: true, min: 0 } } },
  authorPage: { params: { slug: { type: 'string', required: true } }, query: { ...page, sort: { type: 'string', maxLength: 20 } } },
  track: { params: idParam, body: { kind: { type: 'enum', values: ['click', 'impression'], required: true } } },
  banners: { query: { placement: { type: 'enum', values: ['home_hero', 'home_popup', 'sidebar', 'reader'] } } },
  library: { query: { shelf: { type: 'enum', values: ['reading', 'plan', 'completed', 'paused', 'dropped'] }, following: { type: 'boolean' }, favorite: { type: 'boolean' }, q: { type: 'string', maxLength: 100 }, sort: { type: 'enum', values: ['recent', 'title', 'manual'] }, ...page } },
  libraryPut: { params: { bookId: idParam.id }, body: { shelf: { type: 'enum', values: ['reading', 'plan', 'completed', 'paused', 'dropped'] }, is_following: { type: 'boolean' }, is_favorite: { type: 'boolean' }, note: { type: 'string', maxLength: 2000, nullable: true }, sort_order: { type: 'integer' } } },
  bookParam: { params: { bookId: idParam.id } },
  progress: {
    body: {
      chapter_id: { type: 'integer', required: true, min: 1 }, percent: { type: 'number', required: true, min: 0, max: 100 }, page_number: { type: 'integer', min: 0 }, scroll_position: { type: 'integer', min: 0 },
      device_id: { type: 'string', maxLength: 64 }, duration_seconds: { type: 'integer', min: 0, max: 7200 }
    }
  },
  history: { query: { ...page } },
  historyClear: { query: { book_id: { type: 'integer' } } },
  bookmarkAdd: { body: { chapter_id: { type: 'integer', required: true, min: 1 }, page_number: { type: 'integer', min: 0 }, scroll_position: { type: 'integer', min: 0 }, note: { type: 'string', maxLength: 500 } } },
  bookmarkList: { query: { book_id: { type: 'integer' } } },
  bookmarkUpdate: { params: idParam, body: { note: { type: 'string', maxLength: 500, nullable: true } } },
  id: { params: idParam },
  settings: {
    body: {
      novel: {
        type: 'object', props: {
          font_family: { type: 'string', maxLength: 64 }, font_size: { type: 'integer', min: 10, max: 48 }, line_height: { type: 'number', min: 1, max: 3 }, content_width: { type: 'integer', min: 320, max: 1400 },
          margin: { type: 'integer', min: 0, max: 200 }, theme: { type: 'enum', values: ['light', 'dark', 'sepia', 'custom'] }, background: { type: 'string', maxLength: 16 }, text_color: { type: 'string', maxLength: 16 }, mode: { type: 'enum', values: ['scroll', 'paged'] }
        }
      },
      comic: { type: 'object', props: { mode: { type: 'enum', values: ['vertical', 'single', 'double'] }, direction: { type: 'enum', values: ['ltr', 'rtl'] }, page_gap: { type: 'integer', min: 0, max: 100 }, fit: { type: 'enum', values: ['width', 'height', 'original'] } } }
    }
  },
  unlock: { params: idParam, body: { use_free_unlock: { type: 'boolean' } } },
  // social
  rate: { params: { bookId: idParam.id }, body: { score: { type: 'integer', required: true, min: 1, max: 10 }, review: { type: 'string', maxLength: 5000 } } },
  ratings: { params: { slug: { type: 'string', required: true } }, query: { ...page } },
  commentAdd: { body: { book_id: { type: 'integer', min: 1 }, chapter_id: { type: 'integer', min: 1 }, parent_id: { type: 'integer', min: 1 }, content: { type: 'string', required: true, minLength: 1, maxLength: 3000 } } },
  commentList: { params: { slug: { type: 'string', required: true } }, query: { sort: { type: 'enum', values: ['newest', 'oldest', 'likes'] }, chapter_scope: { type: 'enum', values: ['book', 'all'] }, ...page } },
  commentListChapter: { params: idParam, query: { sort: { type: 'enum', values: ['newest', 'oldest', 'likes'] }, ...page } },
  commentEdit: { params: idParam, body: { content: { type: 'string', required: true, minLength: 1, maxLength: 3000 } } },
  report: {
    body: {
      target_type: { type: 'enum', values: ['book', 'chapter', 'comment', 'user', 'copyright'], required: true }, target_id: { type: 'integer', required: true, min: 1 },
      reason: { type: 'string', required: true, maxLength: 64 }, detail: { type: 'string', maxLength: 5000 }
    }
  },
  paging: { query: { ...page } },
};
