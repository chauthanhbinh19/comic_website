const { paymentService } = require('../services');

class PaymentController {
  async rechargeCoin(req, res, next) {
    try {
      const userId = req.user.id;
      const { coinPackageId, paymentMethod, transactionCode } = req.body;
      const result = await paymentService.handleCoinRechargeSuccess(
        userId,
        coinPackageId,
        paymentMethod,
        transactionCode
      );
      res.status(200).json({ success: true, message: 'Nạp Coin thành công!', data: result });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async subscribeVip(req, res, next) {
    try {
      const userId = req.user.id;
      const { vipPackageId, paymentMethod, transactionCode } = req.body;
      const result = await paymentService.handleVipSubscriptionSuccess(
        userId,
        vipPackageId,
        paymentMethod,
        transactionCode
      );
      res.status(200).json({ success: true, message: 'Đăng ký VIP thành công!', data: result });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }
}

module.exports = new PaymentController();