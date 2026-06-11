const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const FinanceCategory = sequelize.define('FinanceCategory', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    mainType: {
        type: DataTypes.ENUM('Assets', 'Liabilities', 'Equity', 'Revenue', 'Expenses'),
        allowNull: false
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
    tableName: 'finance_categories',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['name', 'mainType']
        }
    ]
});

module.exports = FinanceCategory;
