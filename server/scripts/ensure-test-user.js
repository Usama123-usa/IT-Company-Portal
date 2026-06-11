require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');
const User = require('../models/User');

async function ensureTestUser() {
    try {
        await sequelize.authenticate();
        console.log('Connected to database.');

        const testEmail = 'testuser@test.com';
        const testPassword = 'Password123';
        const testName = 'Test User';
        const testRoles = ['admin', 'employee'];

        let user = await User.findOne({ where: { email: testEmail } });

        if (user) {
            console.log('Test user already exists. Updating password...');
            user.password = testPassword;
            user.name = testName;
            user.roles = testRoles;
            await user.save();
            console.log('Test user updated.');
        } else {
            console.log('Creating test user...');
            await User.create({
                email: testEmail,
                password: testPassword,
                name: testName,
                roles: testRoles
            });
            console.log('Test user created.');
        }

        console.log('\n--- Test Credentials ---');
        console.log(`Email: ${testEmail}`);
        console.log(`Password: ${testPassword}`);
        console.log('------------------------\n');

        process.exit(0);
    } catch (error) {
        console.error('Error ensuring test user:', error);
        process.exit(1);
    }
}

ensureTestUser();
