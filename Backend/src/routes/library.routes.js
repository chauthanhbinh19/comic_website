const express = require('express');
const router = express.Router();
const libraryController = require('../controllers/LibraryController');
const authMiddleware = require('../middlewares/auth.middleware'); // Giả định middleware xác thựcJWT của bạn

router.use(authMiddleware); // Yêu cầu đăng nhập toàn bộ route tủ sách

router.get('/', libraryController.getMyLibrary);
router.post('/', libraryController.addToLibrary);
router.delete('/:storyId', libraryController.removeFromLibrary);

module.exports = router;