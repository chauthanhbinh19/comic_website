const userRepository = require('./user.repository');
const categoryRepository = require('./category.repository');
const storyRepository = require('./story.repository');
const chapterRepository = require('./chapter.repository');
const bookmarkRepository = require('./bookmark.repository');
const ratingRepository = require('./rating.repository');
const commentRepository = require('./comment.repository');
const vipPackageRepository = require('./vipPackage.repository');
const userSubscriptionRepository = require('./userSubscription.repository');
const coinPackageRepository = require('./coinPackage.repository');
const transactionRepository = require('./transaction.repository');
const chapterUnlockRepository = require('./chapterUnlock.repository');

module.exports = {
  userRepository,
  categoryRepository,
  storyRepository,
  chapterRepository,
  bookmarkRepository,
  ratingRepository,
  commentRepository,
  vipPackageRepository,
  userSubscriptionRepository,
  coinPackageRepository,
  transactionRepository,
  chapterUnlockRepository,
};