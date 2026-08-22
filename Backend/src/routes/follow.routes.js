const express = require('express');
const router = express.Router();
const { followController } = require('../controllers');
const { authMiddleware } = require('../middlewares/auth.middleware');

// router.use(authMiddleware);

router.post('/toggle', followController.toggleFollow);
router.get('/my-follows', followController.getMyFollows);

module.exports = router;