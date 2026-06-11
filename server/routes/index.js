const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const settingsRoutes = require('./settingsRoutes');
const employeeRoutes = require('./employeeRoutes');
const attendanceRoutes = require('./attendanceRoutes');
const assetRoutes = require('./assetRoutes');
const holidayRoutes = require('./holidayRoutes');
const clientRoutes = require('./clientRoutes');
const projectRoutes = require('./projectRoutes');
const financeRoutes = require('./financeRoutes');
const reportRoutes = require('./reportRoutes');
const fileRoutes = require('./fileRoutes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/settings', settingsRoutes);
router.use('/employees', employeeRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/holidays', holidayRoutes);
router.use('/clients', clientRoutes);
router.use('/projects', projectRoutes);
router.use('/finance', financeRoutes);
router.use('/reports', reportRoutes);
router.use('/', fileRoutes);
router.use('/', assetRoutes);

// For backwards compatibility with the frontend that calls /api/login
const authController = require('../controllers/authController');
router.post('/login', authController.login);

module.exports = router;
