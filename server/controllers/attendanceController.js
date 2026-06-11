const { Op } = require('sequelize');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const Holiday = require('../models/Holiday');

const getAttendance = async (req, res) => {
    try {
        const { date, startDate, endDate, employeeId } = req.query;
        let query = {};

        if (employeeId) {
            query.employeeId = employeeId;
        }

        if (date) {
            query.date = date; // Expects YYYY-MM-DD
        } else if (startDate && endDate) {
            query.date = { [Op.between]: [startDate, endDate] };
        } else if (!employeeId) {
            const now = new Date();
            const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000));
            const today = localDate.toISOString().split('T')[0];
            query.date = today;
        }

        const attendanceRecords = await Attendance.findAll({
            where: query,
            include: [{ model: Employee }],
            order: [['date', 'DESC']]
        });

        res.json(attendanceRecords);
    } catch (error) {
        console.error('Error fetching attendance:', error);
        res.status(500).json({ message: 'Error fetching attendance details' });
    }
};

const markAttendance = async (req, res) => {
    try {
        const { employeeId, status } = req.body;
        if (!employeeId || !status) {
            return res.status(400).json({ message: 'employeeId and status are required' });
        }

        // Use the current server local date and time as source of truth
        const now = new Date();
        const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000));
        const todayDateString = localDate.toISOString().split('T')[0];

        // Ensure it's not a weekend (Saturday or Sunday)
        const dayOfWeek = localDate.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            return res.status(400).json({ message: 'Today is a weekend. Attendance cannot be marked.' });
        }

        // Ensure it's not a holiday (check if today falls within any holiday range)
        const holiday = await Holiday.findOne({
            where: {
                start_date: { [Op.lte]: todayDateString },
                end_date: { [Op.gte]: todayDateString }
            }
        });
        if (holiday) {
            return res.status(400).json({ message: `Today is a public holiday (${holiday.holiday_name}) and attendance cannot be marked.` });
        }

        // Check if record already exists for today
        const existing = await Attendance.findOne({ where: { employeeId, date: todayDateString } });
        if (existing) {
            return res.status(400).json({ message: 'Attendance already marked for today and cannot be changed.' });
        }

        let updateData = { status, date: todayDateString, employeeId };

        if (status === 'Present') {
            const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
            updateData.checkIn = timeStr;
            updateData.checkOut = ''; // Leave empty for manual check-out later
        }

        // Create the new record since we validated it doesn't exist
        const record = await Attendance.create(updateData);

        res.json(record);
    } catch (error) {
        console.error('Error marking attendance:', error);
        res.status(500).json({ message: 'Error marking attendance', error: error.message });
    }
};

const checkoutAttendance = async (req, res) => {
    try {
        const { attendanceId, checkOutTime, isHalfDay } = req.body;
        if (!attendanceId) {
            return res.status(400).json({ message: 'attendanceId is required' });
        }

        const record = await Attendance.findByPk(attendanceId);
        if (!record) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        // Default to 06:00 PM if no time provided
        record.checkOut = checkOutTime || '06:00 PM';
        
        if (isHalfDay) {
            record.status = 'Half Leave';
        }

        await record.save();
        res.json(record);
    } catch (error) {
        console.error('Error checking out:', error);
        res.status(500).json({ message: 'Error checking out', error: error.message });
    }
};

const applyLeave = async (req, res) => {
    try {
        const { employeeId, startDate, endDate, leaveType, reason } = req.body;
        if (!employeeId || !startDate || !endDate || !leaveType) {
            return res.status(400).json({ message: 'employeeId, startDate, endDate, leaveType are required' });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
            return res.status(400).json({ message: 'Invalid date range' });
        }

        const savedRecords = [];
        let currentDate = new Date(start);

        while (currentDate <= end) {
            const dateString = currentDate.toISOString().split('T')[0];

            const dayOfWeek = currentDate.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

            // Skip holidays and weekends for leave application
            const holiday = await Holiday.findOne({
                where: {
                    start_date: { [Op.lte]: dateString },
                    end_date: { [Op.gte]: dateString }
                }
            });

            if (holiday || isWeekend) {
                currentDate.setDate(currentDate.getDate() + 1);
                continue;
            }

            // Upsert the attendance record as Leave for each day in range
            const updateData = {
                status: 'Leave',
                leaveType,
                reason,
                employeeId
            };

            // Find existing record for this date
            const existing = await Attendance.findOne({ where: { employeeId, date: dateString } });

            if (existing) {
                existing.status = 'Leave';
                existing.leaveType = leaveType;
                existing.reason = reason;
                await existing.save();
                savedRecords.push(existing);
            } else {
                updateData.date = dateString;
                const newRecord = await Attendance.create(updateData);
                savedRecords.push(newRecord);
            }

            // move to next day
            currentDate.setDate(currentDate.getDate() + 1);
        }

        res.status(201).json({ message: 'Leave successfully applied', records: savedRecords });
    } catch (error) {
        console.error('Error applying leave:', error);
        res.status(500).json({ message: 'Error applying leave', error: error.message });
    }
};

module.exports = {
    getAttendance,
    markAttendance,
    checkoutAttendance,
    applyLeave
};
