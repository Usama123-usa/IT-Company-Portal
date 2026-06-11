const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AssetCategory = sequelize.define('AssetCategory', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    category_name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'asset_categories',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

module.exports = AssetCategory;
