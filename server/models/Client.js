const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Client = sequelize.define('Client', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    clientName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    companyName: {
        type: DataTypes.STRING
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: false
    },
    alternatePhone: {
        type: DataTypes.STRING
    },
    website: {
        type: DataTypes.STRING
    },
    clientType: {
        type: DataTypes.ENUM('Individual', 'Company'),
        defaultValue: 'Company'
    },
    status: {
        type: DataTypes.ENUM('Active', 'Inactive'),
        defaultValue: 'Active'
    },
    country: {
        type: DataTypes.STRING
    },
    state: {
        type: DataTypes.STRING
    },
    city: {
        type: DataTypes.STRING
    },
    postalCode: {
        type: DataTypes.STRING
    },
    fullAddress: {
        type: DataTypes.TEXT
    },
    currency: {
        type: DataTypes.STRING,
        defaultValue: 'PKR'
    },
    paymentTerms: {
        type: DataTypes.STRING,
        defaultValue: 'Net 30'
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'clients',
    timestamps: true
});

module.exports = Client;
