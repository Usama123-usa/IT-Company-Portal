const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/', verifyToken, attendanceController.getAttendance);
router.post('/mark', verifyToken, attendanceController.markAttendance);
router.post('/checkout', verifyToken, attendanceController.checkoutAttendance);
router.post('/leave', verifyToken, attendanceController.applyLeave);

module.exports = router;
