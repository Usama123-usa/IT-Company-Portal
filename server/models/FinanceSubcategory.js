const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const FinanceCategory = require('./FinanceCategory');

const FinanceSubcategory = sequelize.define('FinanceSubcategory', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'finance_categories',
            key: 'id'
        }
    },
    createdBy: {
        type: DataTypes.STRING,
        allowNull: false
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'finance_subcategories',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['name', 'categoryId']
        }
    ]
});

FinanceSubcategory.belongsTo(FinanceCategory, { foreignKey: 'categoryId', as: 'category' });
FinanceCategory.hasMany(FinanceSubcategory, { foreignKey: 'categoryId' });

module.exports = FinanceSubcategory;
