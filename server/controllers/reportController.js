const { Op } = require('sequelize');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const Holiday = require('../models/Holiday');

const getAttendanceReport = async (req, res) => {
    try {
        const { month, year } = req.query;
        if (!month || !year) {
            return res.status(400).json({ message: 'month (1-12) and year are required' });
        }

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0); // Last day of the month

        // Calculate total weekdays in the month (excluding weekends)
        let totalWorkingDays = 0;
        let currentDate = new Date(startDate);
        while (currentDate <= endDate) {
            const dayOfWeek = currentDate.getDay();
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                totalWorkingDays++;
            }
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Subtract holidays
        const startString = startDate.toISOString().split('T')[0];
        const endString = endDate.toISOString().split('T')[0];
        
        // Find holidays that overlap with the month
        const holidays = await Holiday.findAll({
            where: {
                [Op.or]: [
                    { start_date: { [Op.lte]: endString }, end_date: { [Op.gte]: startString } }
                ]
            }
        });

        let holidayCount = 0;
        holidays.forEach(h => {
            let hStart = new Date(h.start_date);
            let hEnd = new Date(h.end_date);
            
            if (hStart < startDate) hStart = new Date(startDate);
            if (hEnd > endDate) hEnd = new Date(endDate);
            
            let hCurrent = new Date(hStart);
            while (hCurrent <= hEnd) {
                const dayOfWeek = hCurrent.getDay();
                if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                    holidayCount++;
                }
                hCurrent.setDate(hCurrent.getDate() + 1);
            }
        });

        totalWorkingDays -= holidayCount;

        const employees = await Employee.findAll({ order: [['firstName', 'ASC']] });
        const attendanceRecords = await Attendance.findAll({
            where: {
                date: { [Op.between]: [startString, endString] }
            }
        });

        const reportData = employees.map(emp => {
            const empRecords = attendanceRecords.filter(r => r.employeeId === emp.id);
            const present = empRecords.filter(r => r.status === 'Present').length;
            const leave = empRecords.filter(r => r.status === 'Leave').length;
            const halfLeave = empRecords.filter(r => r.status === 'Half Leave').length;
            const absent = empRecords.filter(r => r.status === 'Absent').length;
            
            const effectivePresent = present + (halfLeave * 0.5);
            
            return {
                employee: {
                    id: emp.id,
                    employee_id: emp.employee_id,
                    name: `${emp.firstName} ${emp.lastName}`,
                    department: emp.department,
                    baseSalary: emp.baseSalary,
                    accountNumber: emp.accountNumber,
                    iban: emp.iban
                },
                totalWorkingDays,
                present: effectivePresent,
                halfLeave,
                holidayCount: holidayCount,
                leave,
                absent
            };
        });

        res.json({
            month: parseInt(month),
            year: parseInt(year),
            totalWorkingDays,
            report: reportData
        });

    } catch (error) {
        console.error('Error generating attendance report:', error);
        res.status(500).json({ message: 'Error generating attendance report' });
    }
};

module.exports = {
    getAttendanceReport
};
