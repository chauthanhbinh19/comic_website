const adminService = require('./admin.service');
const authService = require('./auth.service');
const userService = require('./user.service');
const categoryService = require('./category.service');
const storyService = require('./story.service');
const chapterService = require('./chapter.service');
const commentService = require('./comment.service');
const paymentService = require('./payment.service');
const libraryService = require('./library.service');
const readingHistoryService = require('./readingHistory.service');
const tagService = require('./tag.service');
const likeService = require('./like.service');
const followService = require('./follow.service');
const notificationService = require('./notification.service');
const reportService = require('./report.service');
const bannerService = require('./banner.service');

module.exports = {
  adminService,
  authService,
  userService,
  categoryService,
  storyService,
  chapterService,
  commentService,
  paymentService,
  libraryService,
  readingHistoryService,
  tagService,
  likeService,
  followService,
  notificationService,
  reportService,
  bannerService
};