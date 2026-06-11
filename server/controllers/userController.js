const User = require('../models/User');

const getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: { exclude: ['password'] },
            order: [['createdAt', 'DESC']]
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users' });
    }
};

const createUser = async (req, res) => {
    try {
        const { email, password, name, role } = req.body;
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({ email, password, name, roles: role ? [role] : ['employee'] });
        res.status(201).json({ 
            id: user.id, 
            email: user.email, 
            name: user.name, 
            roles: user.roles 
        });
    } catch (error) {
        console.error('USER CREATE ERROR:', error);
        res.status(500).json({ message: 'Error creating user', error: error.message });
    }
};

const updateUser = async (req, res) => {
    try {
        const { name, email, roles, password } = req.body;
        const updateData = { name, email };
        if (roles) updateData.roles = roles;
        if (password) updateData.password = password; 

        const user = await User.findByPk(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        await user.update(updateData);
        res.json({
            message: 'User updated successfully',
            id: user.id,
            name: user.name,
            email: user.email,
            roles: user.roles
        });
    } catch (error) {
        console.error('USER UPDATE ERROR:', error);
        res.status(500).json({ message: 'Error updating user', error: error.message });
    }
};

const deleteUser = async (req, res) => {
    try {
        const deleted = await User.destroy({ where: { id: req.params.id } });
        if (!deleted) return res.status(404).json({ message: 'User not found' });
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting user' });
    }
};

module.exports = {
    getAllUsers,
    createUser,
    updateUser,
    deleteUser
};
