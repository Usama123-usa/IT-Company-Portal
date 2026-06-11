const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Invoice = sequelize.define('Invoice', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    clientName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    invoiceNumber: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    billingAddress: {
        type: DataTypes.TEXT
    },
    issueDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    dueDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    totalAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false
    },
    pkrAmount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false
    },
    exchangeRate: {
        type: DataTypes.DECIMAL(15, 4),
        defaultValue: 1.0
    },
    originalAmount: {
        type: DataTypes.DECIMAL(15, 2)
    },
    currency: {
        type: DataTypes.STRING,
        defaultValue: 'PKR'
    },
    taxAmount: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0.0
    },
    status: {
        type: DataTypes.ENUM('Paid', 'Unpaid', 'Partial'),
        defaultValue: 'Unpaid'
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
    reminderSentStatus: {
        type: DataTypes.ENUM('Not Applicable', 'Pending', 'Sent', 'Failed'),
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
    tableName: 'invoices',
    timestamps: true
});

const InvoiceItem = sequelize.define('InvoiceItem', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    invoice_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'invoices',
            key: 'id'
        }
    },
    description: {
        type: DataTypes.STRING
    },
    qty: {
        type: DataTypes.DECIMAL(10, 2)
    },
    amount: {
        type: DataTypes.DECIMAL(15, 2)
    }
}, {
    tableName: 'invoice_items',
    timestamps: false
});

Invoice.hasMany(InvoiceItem, { foreignKey: 'invoice_id', as: 'lineItems' });
InvoiceItem.belongsTo(Invoice, { foreignKey: 'invoice_id' });

module.exports = { Invoice, InvoiceItem };
