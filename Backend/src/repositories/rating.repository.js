const { Rating } = require('../models');

class RatingRepository {
  async upsertRating(userId, storyId, star, comment) {
    return await Rating.upsert({ userId, storyId, star, comment });
  }
}

module.exports = new RatingRepository();