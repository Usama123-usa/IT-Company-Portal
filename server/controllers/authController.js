const jwt = require('jsonwebtoken');
const User = require('../models/User');

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log('[AUTH] Login attempt for:', email);

        const user = await User.findOne({ where: { email } });
        if (!user) {
            console.log('[AUTH] No user found for email:', email);
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Get the raw stored hash directly to avoid any getter transformations
        const storedHash = user.getDataValue('password');
        if (!storedHash) {
            console.error('[AUTH] No password hash found for user:', email);
            return res.status(500).json({ message: 'User record corrupted: No password' });
        }

        const isMatch = await user.comparePassword(password);
        console.log('[AUTH] Password match result:', isMatch);
        
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        let rolesArray = [];
        try {
            const roles = user.roles; // Uses the hardened getter
            rolesArray = Array.isArray(roles) ? roles : [];
            console.log('[AUTH] Roles for user:', rolesArray);
        } catch (roleError) {
            console.error('[AUTH] Error processing roles:', roleError);
            rolesArray = ['employee'];
        }
        
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('[AUTH] FATAL: JWT_SECRET is not set!');
            return res.status(500).json({ message: 'Server configuration error' });
        }

        const token = jwt.sign(
            { userId: user.id, email: user.email, roles: rolesArray, name: user.name },
            jwtSecret,
            { expiresIn: '30d' }
        );

        console.log('[AUTH] Login successful for:', email);
        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                roles: rolesArray
            }
        });

    } catch (error) {
        console.error('[AUTH] FATAL Login error:', error);
        res.status(500).json({ 
            message: 'Internal Server Error during authentication',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

const verify = async (req, res) => {
    try {
        const user = await User.findByPk(req.userId, {
            attributes: { exclude: ['password'] }
        });
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ 
            valid: true, 
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                roles: user.roles
            } 
        });
    } catch (error) {
        res.status(500).json({ message: 'Verification error' });
    }
};

module.exports = {
    login,
    verify
};
