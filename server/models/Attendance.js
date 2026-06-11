const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Employee = require('./Employee');

const Attendance = sequelize.define('Attendance', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    employeeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'employees',
            key: 'id'
        }
    },
    date: {
        type: DataTypes.DATEONLY, // YYYY-MM-DD
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('Present', 'Absent', 'Late', 'Leave', 'Half Leave'),
        allowNull: false,
        defaultValue: 'Present'
    },
    checkIn: {
        type: DataTypes.STRING(20)
    },
    checkOut: {
        type: DataTypes.STRING(20)
    },
    leaveType: {
        type: DataTypes.STRING
    },
    reason: {
        type: DataTypes.TEXT
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'attendance',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['employeeId', 'date']
        }
    ]
});

Attendance.belongsTo(Employee, { foreignKey: 'employeeId' });
Employee.hasMany(Attendance, { foreignKey: 'employeeId' });

module.exports = Attendance;
