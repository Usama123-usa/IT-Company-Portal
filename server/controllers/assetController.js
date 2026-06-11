const Asset = require('../models/Asset');
const AssetCategory = require('../models/AssetCategory');
const AssetSubcategory = require('../models/AssetSubcategory');
const Employee = require('../models/Employee');

const seedAssetCategories = async () => {
    try {
        const count = await AssetCategory.count();
        if (count === 0) {
            const defaults = [
                { category_name: 'Vehicle' },
                { category_name: 'Electronics' },
                { category_name: 'Office Equipment' },
                { category_name: 'Furniture' },
                { category_name: 'IT Equipment' },
                { category_name: 'Software License' }
            ];
            await AssetCategory.bulkCreate(defaults);
            console.log("Seeded default Asset Categories.");
        }
    } catch (err) {
        console.error("Error seeding Asset Categories:", err);
    }
};

const getCategories = async (req, res) => {
    try {
        const categories = await AssetCategory.findAll({ order: [['category_name', 'ASC']] });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching asset categories' });
    }
};

const createCategory = async (req, res) => {
    try {
        const category = await AssetCategory.create({ category_name: req.body.category_name });
        res.status(201).json(category);
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ message: 'Category already exists' });
        res.status(500).json({ message: 'Error creating category' });
    }
};

const getSubcategories = async (req, res) => {
    try {
        const subcategories = await AssetSubcategory.findAll({
            include: [{ model: AssetCategory, as: 'category' }],
            order: [['subcategory_name', 'ASC']]
        });
        res.json(subcategories);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching asset subcategories' });
    }
};

const createSubcategory = async (req, res) => {
    try {
        const { subcategory_name, category_id } = req.body;
        if (!subcategory_name || !category_id) {
             return res.status(400).json({ message: 'subcategory_name and category_id are required' });
        }
        const subcategory = await AssetSubcategory.create({ subcategory_name, category_id });
        
        const populated = await AssetSubcategory.findByPk(subcategory.id, {
            include: [{ model: AssetCategory, as: 'category' }]
        });
        res.status(201).json(populated);
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ message: 'Subcategory already exists for this category' });
        res.status(500).json({ message: 'Error creating subcategory' });
    }
};

const updateSubcategory = async (req, res) => {
    try {
        const { subcategory_name, category_id } = req.body;
        await AssetSubcategory.update(
            { subcategory_name, category_id },
            { where: { id: req.params.id } }
        );
        const subcategory = await AssetSubcategory.findByPk(req.params.id, {
            include: [{ model: AssetCategory, as: 'category' }]
        });
        
        if (!subcategory) return res.status(404).json({ message: 'Subcategory not found' });
        res.json(subcategory);
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ message: 'Subcategory already exists for this category' });
        res.status(500).json({ message: 'Error updating subcategory' });
    }
};

const deleteSubcategory = async (req, res) => {
    try {
        const assetCount = await Asset.count({ where: { subcategory_id: req.params.id } });
        if (assetCount > 0) {
            return res.status(400).json({ message: 'Cannot delete subcategory because assets are assigned to it.' });
        }

        const deleted = await AssetSubcategory.destroy({ where: { id: req.params.id } });
        if (!deleted) return res.status(404).json({ message: 'Subcategory not found' });
        res.json({ message: 'Subcategory deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting subcategory' });
    }
};

const getAssets = async (req, res) => {
    try {
        const assets = await Asset.findAll({
            include: [
                { model: AssetCategory, as: 'category' },
                { model: AssetSubcategory, as: 'subcategory' },
                { model: Employee, as: 'assignedEmployee' }
            ],
            order: [['created_at', 'DESC']]
        });
        res.json(assets);
    } catch (error) {
        console.error('[ASSETS] getAssets error:', error.message, '\nStack:', error.stack);
        res.status(500).json({ message: 'Error fetching assets', detail: error.message });
    }
};

const createAsset = async (req, res) => {
    try {
        const asset = await Asset.create(req.body);
        res.status(201).json(asset);
    } catch (error) {
        res.status(500).json({ message: 'Error creating asset', error: error.message });
    }
};

const updateAsset = async (req, res) => {
    try {
        await Asset.update(req.body, { where: { id: req.params.id } });
        const asset = await Asset.findByPk(req.params.id);
        if (!asset) return res.status(404).json({ message: 'Asset not found' });
        res.json(asset);
    } catch (error) {
        res.status(500).json({ message: 'Error updating asset' });
    }
};

const deleteAsset = async (req, res) => {
    try {
        const deleted = await Asset.destroy({ where: { id: req.params.id } });
        if (!deleted) return res.status(404).json({ message: 'Asset not found' });
        res.json({ message: 'Asset deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting asset' });
    }
};

module.exports = {
    seedAssetCategories,
    getCategories,
    createCategory,
    getSubcategories,
    createSubcategory,
    updateSubcategory,
    deleteSubcategory,
    getAssets,
    createAsset,
    updateAsset,
    deleteAsset
};
