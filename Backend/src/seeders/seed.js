'use strict';
// Idempotent seed: permissions, system roles, role->permission links, the first Super Admin (optional)
// and (optional) demo data.
//   npm run db:seed                         base data + sample data (20 users, 300 books, 150-250 chapters each)
//   node src/seeders/seed.js --reset        delete previous sample data, then create it again
//   node src/seeders/seed.js --no-demo      base data only (use this on production)
// ADMIN_EMAIL / ADMIN_PASSWORD env vars create the first super admin if none exists.
// Demo users: demo01@example.com ... demo20@example.com, password Demo@12345.
// Demo size can be changed with env vars: DEMO_USERS, DEMO_BOOKS, DEMO_MIN_CHAPTERS, DEMO_MAX_CHAPTERS.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Permission, Role, RolePermission, User, Wallet, Author, Category, Book, BookAuthor, BookCategory, Chapter, ChapterContent, sequelize } = require('../models');
const { ALL, ROLES } = require('../constants/permissions');
const { make: slugOf } = require('../utils/slug');

/* ------------------------------------------------------------------ base seed */
async function seedBase() {
  await sequelize.transaction(async t => {
    const existing = new Map((await Permission.findAll({ transaction: t })).map(p => [p.code, p]));
    for (const code of ALL) {
      const [module_, action] = code.split('.');
      if (!existing.has(code)) existing.set(code, await Permission.create({ code, module: module_, description: `${module_}: ${action}` }, { transaction: t }));
    }
    for (const def of ROLES) {
      const [role] = await Role.findOrCreate({ where: { name: def.name }, defaults: { display_name: def.display_name, scope: def.scope, level: def.level, is_system: true }, transaction: t });
      // system roles are re-synced from code; custom roles are never touched
      await role.update({ display_name: def.display_name, scope: def.scope, level: def.level, is_system: true }, { transaction: t });
      await RolePermission.destroy({ where: { role_id: role.id }, transaction: t });
      await RolePermission.bulkCreate(def.permissions.map(code => ({ role_id: role.id, permission_id: existing.get(code).id })), { transaction: t });
    }
  });
  console.log(`permissions: ${ALL.length}, system roles: ${ROLES.length}`);

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  const superRole = await Role.findOne({ where: { name: 'super_admin' } });
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters');
    if (await User.count({ where: { role_id: superRole.id }, paranoid: false })) console.log('super admin already exists, skipped');
    else {
      await sequelize.transaction(async t => {
        const u = await User.create({ email: ADMIN_EMAIL.toLowerCase(), display_name: 'Super Admin', role_id: superRole.id, status: 'active', email_verified_at: new Date(),
          password_hash: await bcrypt.hash(ADMIN_PASSWORD, Number(process.env.BCRYPT_ROUNDS || 12)) }, { transaction: t });
        await Wallet.create({ user_id: u.id }, { transaction: t });
      });
      console.log(`super admin created: ${ADMIN_EMAIL}`);
    }
  } else console.log('ADMIN_EMAIL/ADMIN_PASSWORD not set: no admin account created');
}

/* ------------------------------------------------------------------ demo seed */
const USERS = Number(process.env.DEMO_USERS || 20);
const BOOKS = Number(process.env.DEMO_BOOKS || 300);
const MIN_CH = Number(process.env.DEMO_MIN_CHAPTERS || 150);
const MAX_CH = Number(process.env.DEMO_MAX_CHAPTERS || 250);
const PASSWORD = 'Demo@12345';
const EMAIL_RE = /^demo\d+@example\.com$/;
const SLUG_PREFIX = 'demo-';

// small deterministic PRNG so every run produces the same data
let seedState = 20261202;
const rnd = () => { seedState = (seedState * 1664525 + 1013904223) % 4294967296; return seedState / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];

const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const DEM = ['Văn', 'Thị', 'Minh', 'Quốc', 'Thu', 'Hải', 'Ngọc', 'Gia', 'Anh', 'Đức'];
const TEN = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Lan', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Trang', 'Uyên', 'Vy'];

const CATEGORIES = ['Tiên hiệp', 'Huyền huyễn', 'Kiếm hiệp', 'Đô thị', 'Ngôn tình', 'Khoa huyễn', 'Lịch sử', 'Trinh thám', 'Kinh dị', 'Hài hước', 'Võng du', 'Đồng nhân'];
const AUTHORS = ['Thiên Tằm Thổ Đậu', 'Ngã Cật Tây Hồng Thị', 'Nhĩ Căn', 'Mộng Nhập Thần Cơ', 'Lục Nguyệt', 'Phong Lăng Thiên Hạ', 'Cố Mạn', 'Tiểu Bạch', 'Hắc Sơn Lão Quỷ', 'Bạch Y Khách', 'Thanh Phong', 'Mặc Vũ', 'Dạ Thiên Tử', 'Tuyết Nhi', 'Lãnh Nguyệt', 'Vân Du Khách', 'Hỏa Phượng', 'Kim Long', 'Nguyệt Hạ', 'Thiên Lam'];

const T_A = ['Thần', 'Kiếm', 'Long', 'Phượng', 'Thiên', 'Huyết', 'Vô Cực', 'Hỗn Độn', 'Bất Diệt', 'Cửu U', 'Chí Tôn', 'Đại Đạo', 'Ma', 'Tiên', 'Nghịch'];
const T_B = ['Vương', 'Đế', 'Tôn', 'Chủ', 'Giả', 'Sư', 'Hoàng', 'Thánh', 'Quân', 'Tộc'];
const T_C = ['Trọng Sinh', 'Tái Xuất', 'Truyền Kỳ', 'Phục Hưng', 'Giáng Thế', 'Vô Song', 'Chi Lộ', 'Quật Khởi', 'Hồi Ký', 'Lục'];

const S1 = ['Gió lạnh thổi qua đỉnh núi', 'Trong căn phòng nhỏ', 'Ánh trăng chiếu xuống sân', 'Tiếng chuông chùa vang xa', 'Nhân vật chính siết chặt thanh kiếm', 'Cả đại sảnh bỗng im phăng phắc', 'Mưa rơi lất phất ngoài hiên', 'Người đàn ông áo xám bước vào quán trọ'];
const S2 = ['mang theo mùi đất ẩm và một nỗi bất an khó gọi tên.', 'khiến ai nấy đều nín thở chờ đợi.', 'như thể số phận đang gõ cửa từng người.', 'và mọi ánh mắt đều đổ dồn về phía hắn.', 'nhưng hắn vẫn giữ vẻ bình thản khó đoán.', 'còn bí mật năm xưa thì vẫn chưa ai dám nhắc tới.'];
const S3 = ['Hắn hiểu rằng con đường phía trước còn rất dài.', 'Không ai biết rằng một trận chiến lớn sắp bắt đầu.', 'Trong lòng hắn, một quyết định đã được đưa ra.', 'Lời hứa năm đó vẫn còn văng vẳng bên tai.', 'Sức mạnh trong cơ thể bắt đầu cuộn trào dữ dội.', 'Đối phương cười nhạt, tay đã đặt lên chuôi đao.', 'Mọi chuyện chỉ mới là khởi đầu mà thôi.'];

const sentence = () => `${pick(S1)} ${pick(S2)}`;
const paragraph = () => Array.from({ length: int(2, 4) }, () => (rnd() < 0.6 ? sentence() : pick(S3))).join(' ');
const chapterBody = () => Array.from({ length: int(4, 7) }, () => `<p>${paragraph()}</p>`).join('\n');
const countWords = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const bookTitle = i => `${pick(T_A)} ${pick(T_B)} ${pick(T_C)} ${i}`; // numeric suffix keeps titles and slugs unique

async function resetDemo() {
  const books = await Book.findAll({ where: { slug: { [Op.like]: `${SLUG_PREFIX}%` } }, paranoid: false, attributes: ['id'] });
  const ids = books.map(b => b.id);
  for (let b = 0; b < ids.length; b += 50) {
    const part = ids.slice(b, b + 50);
    const chapters = await Chapter.findAll({ where: { book_id: part }, paranoid: false, attributes: ['id'] });
    const cids = chapters.map(c => c.id);
    for (let i = 0; i < cids.length; i += 1000) await ChapterContent.destroy({ where: { chapter_id: cids.slice(i, i + 1000) } });
    await Chapter.destroy({ where: { book_id: part }, force: true });
    await BookAuthor.destroy({ where: { book_id: part } });
    await BookCategory.destroy({ where: { book_id: part } });
    await Book.destroy({ where: { id: part }, force: true });
  }
  const users = await User.findAll({ where: { email: { [Op.like]: 'demo%@example.com' } }, paranoid: false, attributes: ['id', 'email'] });
  const uids = users.filter(u => EMAIL_RE.test(u.email)).map(u => u.id);
  if (uids.length) { await Wallet.destroy({ where: { user_id: uids } }); await User.destroy({ where: { id: uids }, force: true }); }
  console.log(`reset: removed ${ids.length} demo books, ${uids.length} demo users`);
}

async function seedDemoUsers() {
  const role = await Role.findOne({ where: { name: 'reader' } });
  if (!role) throw new Error('Role "reader" missing');
  const hash = await bcrypt.hash(PASSWORD, 10);
  const users = [];
  for (let i = 1; i <= USERS; i += 1) {
    const n = String(i).padStart(2, '0');
    const [u] = await User.findOrCreate({
      where: { email: `demo${n}@example.com` },
      defaults: { username: `demo${n}`, display_name: `${pick(HO)} ${pick(DEM)} ${pick(TEN)}`, password_hash: hash, role_id: role.id, status: 'active', email_verified_at: new Date() },
    });
    await Wallet.findOrCreate({ where: { user_id: u.id }, defaults: { user_id: u.id } });
    users.push(u);
  }
  console.log(`demo users: ${users.length} (demoNN@example.com / ${PASSWORD})`);
  return users;
}

async function seedDemoTaxonomy() {
  const cats = [], authors = [];
  for (let i = 0; i < CATEGORIES.length; i += 1) {
    const [c] = await Category.findOrCreate({ where: { slug: slugOf(CATEGORIES[i]) }, defaults: { name: CATEGORIES[i], sort_order: i, is_active: true }, paranoid: false });
    cats.push(c);
  }
  for (const name of AUTHORS) {
    const [a] = await Author.findOrCreate({ where: { slug: `${SLUG_PREFIX}${slugOf(name)}` }, defaults: { name, type: 'author', status: 'active' }, paranoid: false });
    authors.push(a);
  }
  return { cats, authors };
}

async function seedDemoBook(i, { cats, authors }, actorId) {
  const title = bookTitle(i);
  const paidBook = rnd() < 0.3;            // ~30% of books have paid chapters after the first 20
  const total = int(MIN_CH, MAX_CH);
  const now = Date.now();
  const startAt = now - total * 86400000;   // one chapter per day, ending today

  return sequelize.transaction(async t => {
    const book = await Book.create({
      title, slug: `${SLUG_PREFIX}${slugOf(title)}`,
      description: `Truyện demo số ${i}. ${paragraph()}`,
      content_type: pick(['novel', 'web_novel', 'light_novel']), chapter_format: 'text', language: 'vi', country: 'Việt Nam',
      age_rating: 'all', audience: pick(['all', 'male', 'female']),
      status: pick(['ongoing', 'ongoing', 'completed']), publish_status: 'published',
      is_featured: i <= 12, is_recommended: i % 7 === 0, access_type: 'free',
      released_at: new Date(startAt), last_chapter_at: new Date(now), chapter_count: total,
      view_count: int(1000, 500000), favorite_count: int(0, 3000), follow_count: int(0, 5000),
      rating_avg: (3 + rnd() * 2).toFixed(2), rating_count: int(0, 500),
      created_by: actorId, updated_by: actorId,
    }, { transaction: t });

    await BookAuthor.create({ book_id: book.id, author_id: pick(authors).id, role: 'author' }, { transaction: t });
    const mine = new Set(); const want = int(1, 3); while (mine.size < want) mine.add(pick(cats).id);
    await BookCategory.bulkCreate([...mine].map(category_id => ({ book_id: book.id, category_id })), { transaction: t });

    const bodies = [];
    const rows = Array.from({ length: total }, (_, k) => {
      const number = k + 1, body = chapterBody(), paid = paidBook && number > 20;
      bodies.push(body);
      return {
        book_id: book.id, number, title: `Chương ${number}: ${pick(T_A)} ${pick(T_B)} ${pick(T_C)}`, sort_order: number,
        access_type: paid ? 'paid' : 'free', price: paid ? pick([50, 100, 150]) : 0,
        status: 'published', published_at: new Date(startAt + k * 86400000), word_count: countWords(body), view_count: int(0, 20000),
        created_by: actorId, updated_by: actorId,
      };
    });
    await Chapter.bulkCreate(rows, { transaction: t });
    const saved = await Chapter.findAll({ where: { book_id: book.id }, order: [['number', 'ASC']], attributes: ['id'], transaction: t });
    await ChapterContent.bulkCreate(saved.map((c, k) => ({ chapter_id: c.id, body: bodies[k], format: 'html' })), { transaction: t });
    return total;
  });
}

async function seedDemo() {
  if (process.argv.includes('--reset')) await resetDemo();
  else if (await Book.count({ where: { slug: { [Op.like]: `${SLUG_PREFIX}%` } }, paranoid: false })) {
    console.log('demo data already present (add --reset to recreate), skipped'); return;
  }
  const users = await seedDemoUsers();
  const tax = await seedDemoTaxonomy();
  const superRole = await Role.findOne({ where: { name: 'super_admin' } });
  const admin = superRole ? await User.findOne({ where: { role_id: superRole.id } }) : null;
  const actorId = admin ? admin.id : users[0].id;
  let chapters = 0;
  for (let i = 1; i <= BOOKS; i += 1) {
    chapters += await seedDemoBook(i, tax, actorId);
    if (i % 10 === 0) console.log(`demo books: ${i}/${BOOKS}, chapters so far: ${chapters}`);
  }
  console.log(`demo done: ${users.length} users, ${BOOKS} books, ${chapters} chapters`);
}

/* ------------------------------------------------------------------ main */
(async () => {
  await seedBase();
  if (!process.argv.includes('--no-demo')) await seedDemo();
})().then(() => sequelize.close()).catch(e => { console.error('seed failed:', e.message); process.exit(1); });