const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const FinanceCategory = require('./FinanceCategory');
const FinanceSubcategory = require('./FinanceSubcategory');

const FinanceTransaction = sequelize.define('FinanceTransaction', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    mainType: {
        type: DataTypes.ENUM('Assets', 'Liabilities', 'Equity', 'Revenue', 'Expenses'),
        allowNull: false
    },
    units: {
        type: DataTypes.INTEGER,
        defaultValue: 1
    },
    categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'finance_categories',
            key: 'id'
        }
    },
    subcategoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'finance_subcategories',
            key: 'id'
        }
    },
    date: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    invoiceReference: {
        type: DataTypes.STRING
    },
    attachment: {
        type: DataTypes.STRING
    },
    createdBy: {
        type: DataTypes.STRING,
        allowNull: false
    },
    isScheduled: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    scheduledDate: {
        type: DataTypes.DATE
    },
    isRecurring: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    recurringInterval: {
        type: DataTypes.STRING,
        defaultValue: 'None'
    },
    recipientEmail: {
        type: DataTypes.STRING
    },
    emailSentStatus: {
        type: DataTypes.ENUM('Pending', 'Sent', 'Failed'),
        defaultValue: 'Pending'
    },
    lastEmailSentDate: {
        type: DataTypes.DATE
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'finance_transactions',
    timestamps: true
});

FinanceTransaction.belongsTo(FinanceCategory, { foreignKey: 'categoryId', as: 'category' });
FinanceTransaction.belongsTo(FinanceSubcategory, { foreignKey: 'subcategoryId', as: 'subcategory' });

module.exports = FinanceTransaction;
