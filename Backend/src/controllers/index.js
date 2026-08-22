const adminController = require('./admin.controller');
const authController = require('./auth.controller');
const userController = require('./user.controller');
const categoryController = require('./category.controller');
const storyController = require('./story.controller');
const chapterController = require('./chapter.controller');
const commentController = require('./comment.controller');
const paymentController = require('./payment.controller');

module.exports = {
  adminController,
  authController,
  userController,
  categoryController,
  storyController,
  chapterController,
  commentController,
  paymentController,
};