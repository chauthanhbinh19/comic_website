const express = require('express');
const router = express.Router();
const { paymentController } = require('../controllers');
const { authenticate } = require('../middlewares/auth.middleware');

router.post('/recharge-coin', authenticate, paymentController.rechargeCoin);
router.post('/subscribe-vip', authenticate, paymentController.subscribeVip);

module.exports = router;