const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const upload = require('../middlewares/uploadMiddleware');

router.post('/upload', upload.single('file'), fileController.uploadFile);

module.exports = router;
