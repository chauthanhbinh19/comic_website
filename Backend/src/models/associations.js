'use strict';
// Associations only declare relations; FK constraints live in migrations (constraints:false avoids duplicate DDL on sync).
module.exports = function associate(m) {
  const rel = (A, type, B, fk, opts = {}) => A[type](B, { foreignKey: fk, constraints: false, ...opts });

  // RBAC
  rel(m.Role, 'hasMany', m.User, 'role_id', { as: 'users' });
  rel(m.User, 'belongsTo', m.Role, 'role_id', { as: 'role' });
  m.Role.belongsToMany(m.Permission, { through: m.RolePermission, foreignKey: 'role_id', otherKey: 'permission_id', as: 'permissions', constraints: false });
  m.Permission.belongsToMany(m.Role, { through: m.RolePermission, foreignKey: 'permission_id', otherKey: 'role_id', as: 'roles', constraints: false });

  // Auth
  rel(m.User, 'hasMany', m.RefreshToken, 'user_id', { as: 'sessions' });
  rel(m.RefreshToken, 'belongsTo', m.User, 'user_id', { as: 'user' });
  rel(m.User, 'hasOne', m.Wallet, 'user_id', { as: 'wallet' });
  rel(m.Wallet, 'belongsTo', m.User, 'user_id', { as: 'user' });

  // Catalog
  rel(m.Category, 'belongsTo', m.Category, 'parent_id', { as: 'parent' });
  rel(m.Category, 'hasMany', m.Category, 'parent_id', { as: 'children' });
  m.Book.belongsToMany(m.Author, { through: m.BookAuthor, foreignKey: 'book_id', otherKey: 'author_id', as: 'authors', constraints: false });
  m.Author.belongsToMany(m.Book, { through: m.BookAuthor, foreignKey: 'author_id', otherKey: 'book_id', as: 'books', constraints: false });
  rel(m.BookAuthor, 'belongsTo', m.Author, 'author_id', { as: 'author' });
  rel(m.Book, 'hasMany', m.BookAuthor, 'book_id', { as: 'book_authors' });
  m.Book.belongsToMany(m.Category, { through: m.BookCategory, foreignKey: 'book_id', otherKey: 'category_id', as: 'categories', constraints: false });
  m.Category.belongsToMany(m.Book, { through: m.BookCategory, foreignKey: 'category_id', otherKey: 'book_id', as: 'books', constraints: false });
  m.Book.belongsToMany(m.Tag, { through: m.BookTag, foreignKey: 'book_id', otherKey: 'tag_id', as: 'tags', constraints: false });
  m.Tag.belongsToMany(m.Book, { through: m.BookTag, foreignKey: 'tag_id', otherKey: 'book_id', as: 'books', constraints: false });
  rel(m.Book, 'hasMany', m.BookAltTitle, 'book_id', { as: 'alt_titles' });

  // Chapters
  rel(m.Book, 'hasMany', m.Chapter, 'book_id', { as: 'chapters' });
  rel(m.Chapter, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.Chapter, 'hasOne', m.ChapterContent, 'chapter_id', { as: 'content' });
  rel(m.Chapter, 'hasMany', m.ChapterImage, 'chapter_id', { as: 'images' });
  rel(m.Chapter, 'hasMany', m.ChapterContentVersion, 'chapter_id', { as: 'versions' });

  // Reader
  rel(m.LibraryItem, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.LibraryItem, 'belongsTo', m.Chapter, 'last_chapter_id', { as: 'last_chapter' });
  rel(m.ReadingProgress, 'belongsTo', m.Chapter, 'chapter_id', { as: 'chapter' });
  rel(m.ReadingProgress, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.ReadingHistory, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.ReadingHistory, 'belongsTo', m.Chapter, 'chapter_id', { as: 'chapter' });
  rel(m.Bookmark, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.Bookmark, 'belongsTo', m.Chapter, 'chapter_id', { as: 'chapter' });

  // Interaction
  rel(m.Rating, 'belongsTo', m.User, 'user_id', { as: 'user' });
  rel(m.Rating, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.Comment, 'belongsTo', m.User, 'user_id', { as: 'user' });
  rel(m.Comment, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.Comment, 'belongsTo', m.Chapter, 'chapter_id', { as: 'chapter' });
  rel(m.Comment, 'hasMany', m.Comment, 'parent_id', { as: 'replies' });
  rel(m.Report, 'belongsTo', m.User, 'reporter_id', { as: 'reporter' });
  rel(m.Report, 'belongsTo', m.User, 'handled_by', { as: 'handler' });

  // Membership & money
  rel(m.MembershipPlan, 'hasMany', m.PlanBenefit, 'plan_id', { as: 'benefits' });
  rel(m.UserMembership, 'belongsTo', m.MembershipPlan, 'plan_id', { as: 'plan' });
  rel(m.UserMembership, 'belongsTo', m.User, 'user_id', { as: 'user' });
  rel(m.SubscriptionHistory, 'belongsTo', m.MembershipPlan, 'plan_id', { as: 'plan' });
  rel(m.PaymentTransaction, 'belongsTo', m.User, 'user_id', { as: 'user' });
  rel(m.PaymentTransaction, 'hasMany', m.Refund, 'payment_transaction_id', { as: 'refunds' });
  rel(m.WalletTransaction, 'belongsTo', m.Wallet, 'wallet_id', { as: 'wallet' });
  rel(m.ChapterPurchase, 'belongsTo', m.Chapter, 'chapter_id', { as: 'chapter' });
  rel(m.ChapterPurchase, 'belongsTo', m.Book, 'book_id', { as: 'book' });
  rel(m.Invoice, 'belongsTo', m.PaymentTransaction, 'payment_transaction_id', { as: 'payment' });
  rel(m.CouponRedemption, 'belongsTo', m.Coupon, 'coupon_id', { as: 'coupon' });

  // Notifications / audit
  rel(m.Notification, 'belongsTo', m.NotificationCampaign, 'campaign_id', { as: 'campaign' });
  rel(m.AuditLog, 'belongsTo', m.User, 'actor_id', { as: 'actor' });
};
