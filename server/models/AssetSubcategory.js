const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const AssetCategory = require('./AssetCategory');

const AssetSubcategory = sequelize.define('AssetSubcategory', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    subcategory_name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    category_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'asset_categories',
            key: 'id'
        }
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'asset_subcategories',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        {
            unique: true,
            fields: ['subcategory_name', 'category_id']
        }
    ]
});

AssetSubcategory.belongsTo(AssetCategory, { foreignKey: 'category_id', as: 'category' });
AssetCategory.hasMany(AssetSubcategory, { foreignKey: 'category_id' });

module.exports = AssetSubcategory;
