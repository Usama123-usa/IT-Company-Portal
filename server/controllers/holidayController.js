const { Op } = require('sequelize');
const Holiday = require('../models/Holiday');

const getAllHolidays = async (req, res) => {
    try {
        const holidays = await Holiday.findAll({ order: [['start_date', 'ASC']] });
        res.json(holidays);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching holidays' });
    }
};

const createHoliday = async (req, res) => {
    try {
        const { holiday_name, start_date, end_date, description } = req.body;
        if (!holiday_name || !start_date || !end_date) {
            return res.status(400).json({ message: 'holiday_name, start_date, and end_date are required' });
        }

        const existing = await Holiday.findOne({
            where: {
                [Op.or]: [
                    { start_date: { [Op.lte]: end_date }, end_date: { [Op.gte]: start_date } }
                ]
            }
        });
        if (existing) {
            return res.status(400).json({ message: 'A holiday already exists that overlaps with this date range' });
        }

        const holiday = await Holiday.create({ holiday_name, start_date, end_date, description });
        res.status(201).json(holiday);
    } catch (error) {
        res.status(500).json({ message: 'Error creating holiday', error: error.message });
    }
};

const deleteHoliday = async (req, res) => {
    try {
        const deleted = await Holiday.destroy({ where: { id: req.params.id } });
        if (!deleted) return res.status(404).json({ message: 'Holiday not found' });
        res.json({ message: 'Holiday deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting holiday' });
    }
};

module.exports = {
    getAllHolidays,
    createHoliday,
    deleteHoliday
};
