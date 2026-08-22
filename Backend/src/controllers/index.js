const adminController = require('./admin.controller');
const authController = require('./auth.controller');
const userController = require('./user.controller');
const categoryController = require('./category.controller');
const storyController = require('./story.controller');
const chapterController = require('./chapter.controller');
const commentController = require('./comment.controller');
const paymentController = require('./payment.controller');
const libraryController = require('./library.controller');
const readingHistoryController = require('./readingHistory.controller');
const tagController = require('./tag.controller');
const likeController = require('./like.controller');
const followController = require('./follow.controller');
const notificationController = require('./notification.controller');
const reportController = require('./report.controller');
const bannerController = require('./banner.controller');

module.exports = {
  adminController,
  authController,
  userController,
  categoryController,
  storyController,
  chapterController,
  commentController,
  paymentController,
  libraryController,
  readingHistoryController,
  tagController,
  likeController,
  followController,
  notificationController,
  reportController,
  bannerController
};