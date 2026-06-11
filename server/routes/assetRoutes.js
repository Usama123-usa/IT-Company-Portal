const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Asset Categories
router.get('/asset-categories', verifyToken, assetController.getCategories);
router.post('/asset-categories', verifyToken, assetController.createCategory);

// Asset Subcategories
router.get('/asset-subcategories', verifyToken, assetController.getSubcategories);
router.post('/asset-subcategories', verifyToken, assetController.createSubcategory);
router.put('/asset-subcategories/:id', verifyToken, assetController.updateSubcategory);
router.delete('/asset-subcategories/:id', verifyToken, assetController.deleteSubcategory);

// Assets
router.get('/assets', verifyToken, assetController.getAssets);
router.post('/assets', verifyToken, assetController.createAsset);
router.put('/assets/:id', verifyToken, assetController.updateAsset);
router.delete('/assets/:id', verifyToken, assetController.deleteAsset);

module.exports = router;
