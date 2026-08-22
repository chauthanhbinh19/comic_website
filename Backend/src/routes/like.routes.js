const express = require('express');
const router = express.Router();
const { likeController } = require('../controllers');
const { authMiddleware } = require('../middlewares/auth.middleware');

// router.use(authMiddleware);

router.post('/toggle', likeController.toggleLike);
router.get('/my-likes', likeController.getMyLikes);

module.exports = router;