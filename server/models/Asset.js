const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const AssetCategory = require('./AssetCategory');
const AssetSubcategory = require('./AssetSubcategory');
const Employee = require('./Employee');

const Asset = sequelize.define('Asset', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    asset_name: {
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
    subcategory_id: {
        type: DataTypes.INTEGER,
        references: {
            model: 'asset_subcategories',
            key: 'id'
        }
    },
    description: {
        type: DataTypes.TEXT
    },
    purchase_date: {
        type: DataTypes.STRING(10) // YYYY-MM-DD
    },
    purchase_price: {
        type: DataTypes.DECIMAL(15, 2)
    },
    location: {
        type: DataTypes.STRING
    },
    assigned_to: {
        type: DataTypes.INTEGER,
        references: {
            model: 'employees',
            key: 'id'
        }
    },
    notes: {
        type: DataTypes.TEXT
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'assets',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

Asset.belongsTo(AssetCategory, { foreignKey: 'category_id', as: 'category' });
Asset.belongsTo(AssetSubcategory, { foreignKey: 'subcategory_id', as: 'subcategory' });
Asset.belongsTo(Employee, { foreignKey: 'assigned_to', as: 'assignedEmployee' });

module.exports = Asset;
