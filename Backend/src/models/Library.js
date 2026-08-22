const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Library extends Model {
    static associate(models) {
      Library.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      Library.belongsTo(models.Story, { foreignKey: 'story_id', as: 'story' });
      Library.belongsTo(models.Chapter, { foreignKey: 'last_read_chapter_id', as: 'lastReadChapter' });
    }
  }

  Library.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      story_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('reading', 'plan_to_read', 'completed'),
        defaultValue: 'reading',
      },
      last_read_chapter_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Library',
      tableName: 'Libraries',
      underscored: true,
    }
  );

  return Library;
};