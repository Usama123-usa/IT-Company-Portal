const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    roles: {
        type: DataTypes.TEXT, // Store as JSON string
        get() {
            try {
                const rawValue = this.getDataValue('roles');
                if (!rawValue) return ['employee'];
                if (typeof rawValue !== 'string') return Array.isArray(rawValue) ? rawValue : ['employee'];
                return JSON.parse(rawValue);
            } catch (e) {
                console.error('Error parsing roles JSON:', e);
                return ['employee'];
            }
        },
        set(value) {
            this.setDataValue('roles', JSON.stringify(value));
        }
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    mongodb_id: {
        type: DataTypes.STRING(24),
        allowNull: true
    }
}, {
    tableName: 'users',
    timestamps: true,
    hooks: {
        beforeSave: async (user) => {
            if (user.changed('password')) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        }
    }
});

// Instance method to compare password
User.prototype.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = User;
