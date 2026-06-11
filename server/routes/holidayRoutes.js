const express = require('express');
const router = express.Router();
const holidayController = require('../controllers/holidayController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/', verifyToken, holidayController.getAllHolidays);
router.post('/', verifyToken, holidayController.createHoliday);
router.delete('/:id', verifyToken, holidayController.deleteHoliday);

module.exports = router;
