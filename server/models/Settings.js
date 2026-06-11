const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Settings = sequelize.define('Settings', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    companyName: {
        type: DataTypes.STRING,
        defaultValue: 'zeltacode'
    },
    companyLogo: {
        type: DataTypes.STRING,
        defaultValue: ''
    },
    supportEmail: {
        type: DataTypes.STRING,
        defaultValue: 'ops@acme.com'
    },
    phone: {
        type: DataTypes.STRING,
        defaultValue: '+1 (555) 000-1234'
    },
    address: {
        type: DataTypes.TEXT,
        defaultValue: '795 Folsom Ave, Suite 600, San Francisco, CA 94107'
    },
    currency: {
        type: DataTypes.STRING,
        defaultValue: 'PKR'
    },
    taxSlab: {
        type: DataTypes.STRING,
        defaultValue: '15% GST'
    },
    twoFactorEnabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    passwordPolicy: {
        type: DataTypes.STRING,
        defaultValue: 'Enterprise Strict (12+ characters, alphanumeric)'
    },
    sessionTimeout: {
        type: DataTypes.INTEGER,
        defaultValue: 30
    },
    lockAfter: {
        type: DataTypes.INTEGER,
        defaultValue: 5
    },
    taskReminders: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    smtpHost: {
        type: DataTypes.STRING,
        defaultValue: ''
    },
    smtpPort: {
        type: DataTypes.INTEGER,
        defaultValue: 587
    },
    smtpUser: {
        type: DataTypes.STRING,
        defaultValue: ''
    },
    smtpPass: {
        type: DataTypes.STRING,
        defaultValue: ''
    },
    smtpFrom: {
        type: DataTypes.STRING,
        defaultValue: ''
    },
    smtpSecure: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    enableEmailNotifications: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    notificationRecipients: {
        type: DataTypes.TEXT, // Store as JSON string
        get() {
            const rawValue = this.getDataValue('notificationRecipients');
            return rawValue ? JSON.parse(rawValue) : [];
        },
        set(value) {
            this.setDataValue('notificationRecipients', JSON.stringify(value));
        }
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'settings',
    timestamps: true
});

// Static method to get or create settings
Settings.getSettings = async function() {
    let settings = await this.findOne();
    if (!settings) {
        settings = await this.create({});
    }
    return settings;
};

module.exports = Settings;
