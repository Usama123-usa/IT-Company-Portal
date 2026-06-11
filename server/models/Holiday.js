const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Holiday = sequelize.define('Holiday', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    holiday_name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    start_date: {
        type: DataTypes.STRING(10), // YYYY-MM-DD
        allowNull: false
    },
    end_date: {
        type: DataTypes.STRING(10), // YYYY-MM-DD
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'holidays',
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    indexes: [
        {
            fields: ['start_date', 'end_date']
        }
    ]
});

module.exports = Holiday;
