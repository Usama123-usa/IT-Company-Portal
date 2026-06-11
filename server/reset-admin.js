require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function main() {
    const { sequelize } = require('./config/database');
    const User = require('./models/User');

    // 1. Find admin user
    const user = await User.findOne({ where: { email: 'admin@test.com' } });
    if (!user) {
        console.error('ERROR: No user found with email admin@test.com');
        process.exit(1);
    }

    // 2. Check current password
    const rawHash = user.getDataValue('password');
    console.log('Current hash (first 20 chars):', rawHash.substring(0, 20));
    const match123456 = await bcrypt.compare('123456', rawHash);
    console.log('Does "123456" match?', match123456);
    const matchAdmin123 = await bcrypt.compare('Admin@123', rawHash);
    console.log('Does "Admin@123" match?', matchAdmin123);

    // 3. Reset password to "Admin@123" using raw SQL to bypass hooks
    const newHash = bcrypt.hashSync('Admin@123', 10);
    await sequelize.query(
        "UPDATE users SET password = ? WHERE email = 'admin@test.com'",
        { replacements: [newHash] }
    );
    console.log('\nPassword reset to: Admin@123');

    // 4. Verify the reset worked
    const freshUser = await User.findOne({ where: { email: 'admin@test.com' } });
    const verifyHash = freshUser.getDataValue('password');
    const verifyMatch = await bcrypt.compare('Admin@123', verifyHash);
    console.log('Verification - new password matches:', verifyMatch);

    // 5. Test JWT sign
    const roles = freshUser.roles;
    console.log('User roles:', roles);
    const token = jwt.sign(
        { userId: freshUser.id, email: freshUser.email, roles: Array.isArray(roles) ? roles : [], name: freshUser.name },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
    );
    console.log('JWT token generated OK, length:', token.length);
    console.log('\nDone! Login with: admin@test.com / Admin@123');
    process.exit(0);
}

main().catch(e => {
    console.error('FATAL:', e.message);
    process.exit(1);
});
