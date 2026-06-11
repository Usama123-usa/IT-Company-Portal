const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Employee = sequelize.define('Employee', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    firstName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    lastName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    employee_id: {
        type: DataTypes.STRING,
        unique: true
    },
    name: {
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
        unique: true
    },
    gender: {
        type: DataTypes.ENUM('Male', 'Female', 'Other', 'Select gender'),
        defaultValue: 'Select gender'
    },
    dateOfBirth: {
        type: DataTypes.DATE
    },
    imageUrl: {
        type: DataTypes.STRING,
        defaultValue: ''
    },
    department: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.STRING,
        allowNull: false
    },
    hireDate: {
        type: DataTypes.DATE
    },
    workLocation: {
        type: DataTypes.ENUM('Remote', 'Office', 'Hybrid'),
        defaultValue: 'Remote'
    },
    bankName: {
        type: DataTypes.STRING
    },
    accountNumber: {
        type: DataTypes.STRING
    },
    iban: {
        type: DataTypes.STRING
    },
    address: {
        type: DataTypes.TEXT
    },
    city: {
        type: DataTypes.STRING
    },
    zipCode: {
        type: DataTypes.STRING
    },
    country: {
        type: DataTypes.STRING
    },
    baseSalary: {
        type: DataTypes.DECIMAL(15, 2)
    },
    currency: {
        type: DataTypes.STRING,
        defaultValue: 'PKR'
    },
    payFrequency: {
        type: DataTypes.ENUM('Monthly', 'Bi-weekly', 'Weekly'),
        defaultValue: 'Monthly'
    },
    contractStartDate: {
        type: DataTypes.DATE
    },
    contractEndDate: {
        type: DataTypes.DATE
    },
    contractType: {
        type: DataTypes.ENUM('Full-time', 'Part-time', 'Contractor', 'Intern'),
        defaultValue: 'Full-time'
    },
    cnicNumber: {
        type: DataTypes.STRING,
        unique: true
    },
    cnicFile: {
        type: DataTypes.STRING
    },
    contractFile: {
        type: DataTypes.STRING
    },
    portalAccess: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    managerPermissions: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    status: {
        type: DataTypes.ENUM('Active', 'On Leave', 'Inactive'),
        defaultValue: 'Active'
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'employees',
    timestamps: true,
    hooks: {
        beforeSave: (employee) => {
            employee.name = `${employee.firstName || ''} ${employee.lastName || ''}`.trim();
        }
    }
});

module.exports = Employee;
