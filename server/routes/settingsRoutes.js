const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/', settingsController.getSettings);
router.put('/', verifyToken, settingsController.updateSettings);
router.post('/test-email', verifyToken, settingsController.testEmail);

module.exports = router;
