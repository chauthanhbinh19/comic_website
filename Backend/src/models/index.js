const { sequelize } = require('../config/db');

// Import tất cả Models
const User = require('./User');
const Category = require('./Category');
const Story = require('./Story');
const Chapter = require('./Chapter');
const Bookmark = require('./Bookmark');
const Rating = require('./Rating');
const Comment = require('./Comment');
const VipPackage = require('./VipPackage');
const UserSubscription = require('./UserSubscription');
const CoinPackage = require('./CoinPackage');
const Transaction = require('./Transaction');
const ChapterUnlock = require('./ChapterUnlock');

// --- THIẾT LẬP MỐI QUAN HỆ ---
Story.belongsToMany(Category, { through: 'story_categories', foreignKey: 'storyId', as: 'categories' });
Category.belongsToMany(Story, { through: 'story_categories', foreignKey: 'categoryId', as: 'stories' });

Story.hasMany(Chapter, { foreignKey: 'storyId', as: 'chapters', onDelete: 'CASCADE' });
Chapter.belongsTo(Story, { foreignKey: 'storyId', as: 'story' });

User.hasMany(Story, { foreignKey: 'uploaderId', as: 'uploadedStories' });
Story.belongsTo(User, { foreignKey: 'uploaderId', as: 'uploader' });

User.belongsToMany(Story, { through: Bookmark, foreignKey: 'userId', as: 'bookmarkedStories' });
Story.belongsToMany(User, { through: Bookmark, foreignKey: 'storyId', as: 'bookmarkedBy' });

User.hasMany(Rating, { foreignKey: 'userId' });
Rating.belongsTo(User, { foreignKey: 'userId' });
Story.hasMany(Rating, { foreignKey: 'storyId' });
Rating.belongsTo(Story, { foreignKey: 'storyId' });

User.hasMany(Comment, { foreignKey: 'userId' });
Comment.belongsTo(User, { foreignKey: 'userId' });
Story.hasMany(Comment, { foreignKey: 'storyId' });
Comment.belongsTo(Story, { foreignKey: 'storyId' });
Chapter.hasMany(Comment, { foreignKey: 'chapterId' });
Comment.belongsTo(Chapter, { foreignKey: 'chapterId' });

User.hasMany(ChapterUnlock, { foreignKey: 'userId', as: 'chapterUnlocks' });
ChapterUnlock.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Chapter.hasMany(ChapterUnlock, { foreignKey: 'chapterId', as: 'unlocks' });
ChapterUnlock.belongsTo(Chapter, { foreignKey: 'chapterId', as: 'chapter' });

User.hasMany(UserSubscription, { foreignKey: 'userId' });
UserSubscription.belongsTo(User, { foreignKey: 'userId' });

VipPackage.hasMany(UserSubscription, { foreignKey: 'vipPackageId' });
UserSubscription.belongsTo(VipPackage, { foreignKey: 'vipPackageId' });

User.hasMany(Transaction, { foreignKey: 'userId' });
Transaction.belongsTo(User, { foreignKey: 'userId' });

Transaction.belongsTo(VipPackage, { foreignKey: 'vipPackageId', nullable: true });
Transaction.belongsTo(CoinPackage, { foreignKey: 'coinPackageId', nullable: true });

// --- HÀM TỰ ĐỘNG TẠO BẢNG ---
const syncDatabase = async () => {
  try {
    // alter: true -> Tự động tạo bảng nếu chưa có, hoặc cập nhật cột nếu model thay đổi
    await sequelize.sync({ alter: true });
    console.log('✅ Tự động đồng bộ toàn bộ bảng vào Database thành công!');
  } catch (error) {
    console.error('❌ Lỗi tự động tạo bảng:', error.message);
  }
};

module.exports = {
  sequelize,
  syncDatabase,
  User,
  Category,
  Story,
  Chapter,
  Bookmark,
  Rating,
  Comment,
  VipPackage,
  UserSubscription,
  CoinPackage,
  Transaction,
  ChapterUnlock,
};