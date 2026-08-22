const { sequelize } = require('../config/db');
const { 
  transactionRepository, 
  userRepository, 
  userSubscriptionRepository, 
  vipPackageRepository, 
  coinPackageRepository 
} = require('../repositories');

class PaymentService {
  // Xử lý khi nạp Coin thành công qua Cổng thanh toán (VNPay / Momo)
  async handleCoinRechargeSuccess(userId, coinPackageId, paymentMethod, transactionCode) {
    const t = await sequelize.transaction();
    try {
      const coinPackage = await coinPackageRepository.findById(coinPackageId);
      if (!coinPackage) throw new Error('Gói Coin không tồn tại!');

      const totalCoins = coinPackage.coinAmount + (coinPackage.bonusCoin || 0);

      // 1. Tạo Transaction
      const transaction = await transactionRepository.create({
        userId,
        coinPackageId,
        transactionCode,
        amount: coinPackage.price,
        paymentMethod,
        type: 'COIN_RECHARGE',
        status: 'SUCCESS',
      }, t);

      // 2. Cộng Coin cho User
      await userRepository.updateCoinBalance(userId, totalCoins, t);

      await t.commit();
      return transaction;
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }

  // Xử lý Mua gói VIP
  async handleVipSubscriptionSuccess(userId, vipPackageId, paymentMethod, transactionCode) {
    const t = await sequelize.transaction();
    try {
      const vipPkg = await vipPackageRepository.findById(vipPackageId);
      if (!vipPkg) throw new Error('Gói VIP không tồn tại!');

      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(startDate.getDate() + vipPkg.durationDays);

      // 1. Tạo Transaction
      const transaction = await transactionRepository.create({
        userId,
        vipPackageId,
        transactionCode,
        amount: vipPkg.price,
        paymentMethod,
        type: 'VIP_SUBSCRIPTION',
        status: 'SUCCESS',
      }, t);

      // 2. Tạo Subscription
      await userSubscriptionRepository.create({
        userId,
        vipPackageId,
        startDate,
        endDate,
        status: 'ACTIVE',
      }, t);

      // 3. Update trạng thái isVip cho User
      await userRepository.update(userId, { isVip: true }, t);

      await t.commit();
      return transaction;
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }
}

module.exports = new PaymentService();