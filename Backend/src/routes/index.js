const express = require('express');
const router = express.Router();

const adminRoutes = require('./admin.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const categoryRoutes = require('./category.routes');
const storyRoutes = require('./story.routes');
const chapterRoutes = require('./chapter.routes');
const commentRoutes = require('./comment.routes');
const paymentRoutes = require('./payment.routes');
const uploadRoutes = require('./upload.routes');
const libraryRoutes = require('./routes/library.routes');

router.use('/admin', adminRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/stories', storyRoutes);
router.use('/chapters', chapterRoutes);
router.use('/comments', commentRoutes);
router.use('/payments', paymentRoutes);
router.use('/upload', uploadRoutes);
router.use('/library', libraryRoutes);

module.exports = router;