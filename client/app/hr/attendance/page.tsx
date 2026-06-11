"use client";

import React, { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import { attendanceService, AttendanceRecord } from "@/services/attendanceService";
import { employeeService, Employee } from "@/services/employeeService";
import { holidayService, Holiday } from "@/services/holidayService";
import { getErrorMessage } from "@/utils/error";

// Local interfaces removed, using centralized definitions from service layer

export default function AttendancePage() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [loading, setLoading] = useState(true);
    const [dateFilter, setDateFilter] = useState("Today");
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [searchQuery, setSearchQuery] = useState("");
    const [attendanceFilter, setAttendanceFilter] = useState("All Status");

    // Leave Modal State
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [leaveEmployeeId, setLeaveEmployeeId] = useState("");
    const [leaveType, setLeaveType] = useState("");
    const [customLeaveType, setCustomLeaveType] = useState("");
    const [leaveStartDate, setLeaveStartDate] = useState("");
    const [leaveEndDate, setLeaveEndDate] = useState("");
    const [leaveReason, setLeaveReason] = useState("");
    const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

    // Holiday Modal State
    const [showHolidayModal, setShowHolidayModal] = useState(false);
    const [holidayName, setHolidayName] = useState("");
    const [holidayStartDate, setHolidayStartDate] = useState("");
    const [holidayEndDate, setHolidayEndDate] = useState("");
    const [holidayDescription, setHolidayDescription] = useState("");
    const [isSubmittingHoliday, setIsSubmittingHoliday] = useState(false);

    // Check-out Modal State
    const [showCheckoutModal, setShowCheckoutModal] = useState(false);
    const [selectedAttendanceId, setSelectedAttendanceId] = useState("");
    const [checkoutTime, setCheckoutTime] = useState("06:00 PM");
    const [isHalfDay, setIsHalfDay] = useState(false);
    const [isSubmittingCheckout, setIsSubmittingCheckout] = useState(false);
    const [showCustomTime, setShowCustomTime] = useState(false);

    const fetchAttendance = useCallback(async (start?: string, end?: string) => {
        try {
            let date;
            if (!(start && end)) {
                date = new Date().toISOString().split('T')[0];
            }
            const data = await attendanceService.getAttendance({ startDate: start, endDate: end, date });
            setAttendanceRecords(data || []);
        } catch (error: unknown) {
            console.error("Error fetching attendance:", error);
        }
    }, []);

    const fetchEmployees = async () => {
        try {
            const data = await employeeService.getAllEmployees();
            setEmployees(data);
        } catch (error) {
            console.error("Error fetching employees:", error);
        }
    };

    const fetchHolidays = async () => {
        try {
            const data = await holidayService.getAllHolidays();
            setHolidays(data);
        } catch (error) {
            console.error("Error fetching holidays:", error);
        }
    };

    useEffect(() => {
        const init = async () => {
            setLoading(true);
            await Promise.all([fetchAttendance(startDate, endDate), fetchEmployees(), fetchHolidays()]);
            setLoading(false);
        };
        init();
    }, [fetchAttendance, startDate, endDate]);

    const handleMarkAttendance = async (employeeId: string, status: string) => {
        try {
            await attendanceService.markAttendance({
                employeeId,
                status,
                date: new Date().toISOString().split('T')[0],
                checkIn: status === 'Present' ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : null
            });
            fetchAttendance();
        } catch (error: unknown) {
            console.error("Error marking attendance:", error);
            alert(getErrorMessage(error));
        }
    };

    const handleCheckOut = async (quickTime?: string, quickHalfLeave?: boolean) => {
        if (!selectedAttendanceId) return;

        const finalTime = quickTime || checkoutTime;
        const finalHalfDay = quickHalfLeave !== undefined ? quickHalfLeave : isHalfDay;

        setIsSubmittingCheckout(true);
        try {
            await attendanceService.checkoutAttendance({
                attendanceId: selectedAttendanceId,
                checkOutTime: finalTime,
                isHalfDay: finalHalfDay
            });
            setShowCheckoutModal(false);
            setShowCustomTime(false);
            fetchAttendance();
        } catch (error: unknown) {
            console.error("Error checking out:", error);
            alert(getErrorMessage(error));
        } finally {
            setIsSubmittingCheckout(false);
        }
    };

    const handleLeaveSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!leaveEmployeeId || !leaveStartDate || !leaveEndDate || !leaveType) return;

        setIsSubmittingLeave(true);
        try {
            await attendanceService.applyLeave({
                employeeId: leaveEmployeeId,
                leaveType: leaveType === "Custom" ? customLeaveType : leaveType,
                startDate: leaveStartDate,
                endDate: leaveEndDate,
                reason: leaveReason
            });
            setShowLeaveModal(false);
            fetchAttendance();
        } catch (error: unknown) {
            console.error("Error submitting leave:", error);
            alert(getErrorMessage(error));
        } finally {
            setIsSubmittingLeave(false);
        }
    };

    const handleHolidaySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!holidayName || !holidayStartDate || !holidayEndDate) return;

        setIsSubmittingHoliday(true);
        try {
            await holidayService.createHoliday({
                holiday_name: holidayName,
                start_date: holidayStartDate,
                end_date: holidayEndDate,
                description: holidayDescription
            });
            setShowHolidayModal(false);
            fetchHolidays();
        } catch (error: unknown) {
            console.error("Error adding holiday:", error);
            alert(getErrorMessage(error));
        } finally {
            setIsSubmittingHoliday(false);
        }
    };

    const handlePeriodChange = (period: string) => {
        setDateFilter(period);
        const now = new Date();
        const local = new Date(now.getTime() - (now.getTimezoneOffset() * 60000));
        let start = local.toISOString().split('T')[0];
        let end = local.toISOString().split('T')[0];

        if (period === "Week") {
            const first = local.getDate() - local.getDay();
            const firstDay = new Date(local.setDate(first)).toISOString().split('T')[0];
            const lastDay = new Date(local.setDate(first + 6)).toISOString().split('T')[0];
            start = firstDay;
            end = lastDay;
        } else if (period === "Month") {
            start = new Date(local.getFullYear(), local.getMonth(), 1).toISOString().split('T')[0];
            end = new Date(local.getFullYear(), local.getMonth() + 1, 0).toISOString().split('T')[0];
        }

        setStartDate(start);
        setEndDate(end);
    };

    const handleExportCSV = () => {
        if (attendanceRecords.length === 0) {
            alert("No data to export");
            return;
        }

        const headers = ["Employee ID", "Name", "Date", "Check-In", "Check-Out", "Status"];
        const rows = attendanceRecords.map(r => {
            const empName = typeof r.employeeId === 'object' ? `${r.employeeId.firstName} ${r.employeeId.lastName}` : 'N/A';
            const empId = typeof r.employeeId === 'object' ? r.employeeId.employee_id || r.employeeId.id.toString() : r.employeeId.toString();
            return [empId, empName, r.date, r.checkIn || '-', r.checkOut || '-', r.status];
        });

        const csvContent = "data:text/csv;charset=utf-8,"
            + headers.join(",") + "\n"
            + rows.map(e => e.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `attendance_export_${startDate}_to_${endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const filteredEmployees = employees.filter(emp => {
        const matchesSearch = (emp.firstName + " " + emp.lastName).toLowerCase().includes(searchQuery.toLowerCase());
        const matchesDept = true; // Add department filter state if needed
        return matchesSearch && matchesDept;
    });

    const stats = {
        total: employees.length,
        present: attendanceRecords.filter(r => r.date === new Date().toISOString().split('T')[0] && r.status === 'Present').length,
        absent: attendanceRecords.filter(r => r.date === new Date().toISOString().split('T')[0] && r.status === 'Absent').length,
        leave: attendanceRecords.filter(r => r.date === new Date().toISOString().split('T')[0] && (r.status === 'Leave' || r.status === 'Half Leave')).length,
    };

    return (
        <div className="flex h-screen bg-[#080808] text-slate-200 overflow-hidden font-sans">
            <Sidebar />

            <main className="flex-1 overflow-y-auto custom-scrollbar pt-4 px-4 lg:px-8">
                <div className="max-w-[1400px] mx-auto space-y-6 pb-20">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#121212] p-6 rounded-2xl border border-[#1F1F1F] shadow-xl">
                        <div className="min-w-0">
                            <h1 className="text-2xl font-black text-white tracking-tight">ATTENDANCE MANAGEMENT</h1>
                            <p className="text-[#8E8E8E] text-sm mt-1">Monitor and manage employee presence and leave cycles.</p>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setShowHolidayModal(true)}
                                className="px-4 py-2 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-amber-500 hover:text-white transition-all shadow-lg shadow-amber-500/10"
                            >
                                <span className="material-symbols-outlined text-[20px]">event_available</span>
                                Manage Holidays
                            </button>
                            <div className="h-8 w-[1px] bg-[#1F1F1F] mx-1"></div>
                            <button className="p-2.5 bg-[#1F1F1F] text-[#8E8E8E] rounded-xl hover:text-white transition-colors border border-white/5">
                                <span className="material-symbols-outlined">refresh</span>
                            </button>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { label: "Total Employees", value: stats.total, color: "blue", icon: "groups" },
                            { label: "Present Today", value: stats.present, color: "green", icon: "check_circle" },
                            { label: "Absent Today", value: stats.absent, color: "red", icon: "cancel" },
                            { label: "On Leave", value: stats.leave, color: "orange", icon: "event_busy" }
                        ].map((stat, i) => (
                            <div key={i} className="bg-[#121212] p-5 rounded-2xl border border-[#1F1F1F] shadow-lg group hover:border-[#19A4FF]/30 transition-all transition-duration-500 min-w-0">

                                <div className="flex justify-between items-start mb-4">
                                    <div className={`p-2 rounded-xl bg-${stat.color === 'blue' ? '[#19A4FF]' : stat.color === 'green' ? 'emerald-500' : stat.color === 'red' ? 'red-500' : '[#FF7615]'}/10 text-${stat.color === 'blue' ? '[#19A4FF]' : stat.color === 'green' ? 'emerald-500' : stat.color === 'red' ? 'red-500' : '[#FF7615]'}`}>
                                        <span className="material-symbols-outlined">{stat.icon}</span>
                                    </div>
                                    <span className="text-[10px] font-black tracking-widest text-[#8E8E8E] uppercase">Live Update</span>
                                </div>
                                <h3 className="text-3xl font-black text-white">{stat.value}</h3>
                                <p className="text-xs text-[#8E8E8E] mt-1 font-medium">{stat.label}</p>
                            </div>
                        ))}
                    </div>

                    {/* Filter Bar */}
                    <section className="bg-[#121212] p-4 rounded-2xl border border-[#1F1F1F] flex flex-wrap items-center justify-between gap-4 shadow-xl">
                        <div className="flex items-center gap-4 flex-1 min-w-[300px]">
                            <div className="relative flex-1 max-w-sm">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8E8E] text-[20px]">search</span>
                                <input
                                    type="text"
                                    placeholder="Search employee by name or ID..."
                                    className="w-full bg-[#080808] border border-[#1F1F1F] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:border-[#19A4FF]/50 outline-none transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <select
                                className="bg-[#080808] border border-[#1F1F1F] rounded-xl px-4 py-2.5 text-xs font-bold text-[#8E8E8E] outline-none hover:border-[#19A4FF]/30 transition-all cursor-pointer"
                                value={attendanceFilter}
                                onChange={(e) => setAttendanceFilter(e.target.value)}
                                title="Filter by status"
                            >
                                <option>All Status</option>
                                <option>Present</option>
                                <option>Absent</option>
                                <option>Late</option>
                                <option>Leave</option>
                                <option>Half Leave</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex p-1 bg-[#080808] border border-[#1F1F1F] rounded-xl">
                                {["Today", "Week", "Month", "Custom"].map((t) => (
                                    <button
                                        key={t}
                                        onClick={() => handlePeriodChange(t)}
                                        className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dateFilter === t ? 'bg-[#19A4FF] text-white shadow-lg' : 'text-[#8E8E8E] hover:text-white'}`}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                            {dateFilter === "Custom" && (
                                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2 duration-300">
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className="bg-[#080808] border border-[#1F1F1F] rounded-lg px-2 py-1 text-[10px] font-bold text-white outline-none focus:border-[#19A4FF]/50 color-scheme-dark"
                                        title="Start Date"
                                    />
                                    <span className="text-[#8E8E8E] text-[10px] font-black">TO</span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className="bg-[#080808] border border-[#1F1F1F] rounded-lg px-2 py-1 text-[10px] font-bold text-white outline-none focus:border-[#19A4FF]/50 color-scheme-dark"
                                        title="End Date"
                                    />
                                </div>
                            )}
                            <button
                                onClick={handleExportCSV}
                                className="px-5 py-2.5 bg-[#19A4FF] text-white text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-[#19A4FF]/80 transition-all shadow-lg shadow-[#19A4FF]/20 flex items-center gap-2"
                            >
                                <span className="material-symbols-outlined text-[16px]">download</span>
                                Export
                            </button>
                        </div>
                    </section>

                    {/* Attendance Table */}
                    <section className="bg-[#121212] rounded-2xl border border-[#1F1F1F] overflow-hidden shadow-xl">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-[#080808]/50 border-b border-[#1F1F1F]">
                                    <th className="px-6 py-4 text-[10px] font-black text-[#8E8E8E] uppercase tracking-widest">Employee Name</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-[#8E8E8E] uppercase tracking-widest">Date</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-[#8E8E8E] uppercase tracking-widest">Dept</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-[#8E8E8E] uppercase tracking-widest">Check In</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-[#8E8E8E] uppercase tracking-widest">Check Out</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-[#8E8E8E] uppercase tracking-widest">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1F1F1F]/50">
                                {loading ? (
                                    <tr><td colSpan={6} className="py-20 text-center"><div className="size-8 border-2 border-[#19A4FF] border-t-transparent rounded-full animate-spin mx-auto"></div></td></tr>
                                ) : (dateFilter === "Today" ? filteredEmployees : attendanceRecords).length === 0 ? (
                                    <tr><td colSpan={6} className="py-20 text-center text-[#8E8E8E] text-sm italic tracking-wide">No data matches your selection</td></tr>
                                ) : dateFilter === "Today" ? (
                                    filteredEmployees.map(emp => {
                                        const record = attendanceRecords.find(r => {
                                            const rEmpId = (typeof r.employeeId === 'object') ? r.employeeId.id : r.employeeId;
                                            return rEmpId === emp.id;
                                        });

                                        const isHoliday = holidays.some(h => startDate >= h.start_date && startDate <= h.end_date);
                                        const holiday = holidays.find(h => startDate >= h.start_date && startDate <= h.end_date);
                                        const isWeekend = new Date().getDay() === 0 || new Date().getDay() === 6;

                                        return (
                                            <tr key={emp.id} className="hover:bg-white/[0.02] transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        {emp.imageUrl ? (
                                                            <>
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img
                                                                    src={emp.imageUrl}
                                                                    alt="Avatar"
                                                                    className="size-8 rounded-full border border-[#1F1F1F] object-cover"
                                                                    onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.firstName + ' ' + emp.lastName)}&background=ff7614&color=fff`; }}
                                                                />
                                                            </>
                                                        ) : (
                                                            <div className="size-8 rounded-full bg-[#1A1A1A] border border-[#1F1F1F] flex items-center justify-center text-[10px] font-bold text-[#8E8E8E]">
                                                                {(emp.firstName?.[0] || "") + (emp.lastName?.[0] || "")}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <p className="text-sm font-semibold text-white">{emp.firstName} {emp.lastName}</p>
                                                            <p className="text-[10px] text-[#8E8E8E] uppercase font-bold tracking-tighter">EMP-{emp.id.toString().padStart(5, '0').toUpperCase()}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-xs font-medium text-[#8E8E8E]">{startDate}</td>
                                                <td className="px-6 py-4 text-xs font-medium text-[#8E8E8E]">{emp.department || "N/A"}</td>
                                                <td className="px-6 py-4 text-xs font-bold text-white tracking-widest">{record?.checkIn || "—"}</td>
                                                <td className="px-6 py-4 text-xs font-bold text-white tracking-widest">{record?.checkOut || "—"}</td>
                                                <td className="px-6 py-4">
                                                    {isHoliday ? (
                                                        <span className="px-3 py-1 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-lg text-[10px] font-black uppercase tracking-widest">{holiday?.holiday_name}</span>
                                                    ) : isWeekend ? (
                                                        <span className="px-3 py-1 bg-slate-500/10 text-slate-500 border border-slate-500/20 rounded-lg text-[10px] font-black uppercase tracking-widest">Weekend</span>
                                                    ) : record ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${record.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                                                                    record.status === 'Absent' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                                                                        'bg-[#FF7615]/10 text-[#FF7615] border border-[#FF7615]/20'
                                                                }`}>
                                                                {record.status}
                                                            </span>
                                                            {record.status === 'Present' && !record.checkOut && (
                                                                <button
                                                                    onClick={() => {
                                                                        setSelectedAttendanceId(record.id.toString());
                                                                        setShowCheckoutModal(true);
                                                                    }}
                                                                    className="px-2 py-1 bg-[#19A4FF] text-white rounded text-[9px] font-black uppercase hover:bg-[#19A4FF]/80 transition-colors"
                                                                >
                                                                    Check Out
                                                                </button>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <button
                                                                onClick={() => handleMarkAttendance(emp.id.toString(), 'Present')}
                                                                className="px-3 py-1 bg-[#19A4FF]/10 text-[#19A4FF] border border-[#19A4FF]/20 rounded-lg text-[10px] font-black uppercase hover:bg-[#19A4FF] hover:text-white transition-all"
                                                            >
                                                                Present
                                                            </button>
                                                            <button
                                                                onClick={() => handleMarkAttendance(emp.id.toString(), 'Absent')}
                                                                className="px-3 py-1 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg text-[10px] font-black uppercase hover:bg-red-500 hover:text-white transition-all"
                                                            >
                                                                Absent
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    setLeaveEmployeeId(emp.id.toString());
                                                                    setShowLeaveModal(true);
                                                                }}
                                                                className="px-3 py-1 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-lg text-[10px] font-black uppercase hover:bg-amber-500 hover:text-white transition-all"
                                                            >
                                                                Leave
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    attendanceRecords.map(record => {
                                        const emp = typeof record.employeeId === 'object' ? record.employeeId : null;
                                        if (!emp) return null;
                                        return (
                                            <tr key={record.id} className="hover:bg-white/[0.02] transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        {emp.imageUrl ? (
                                                            <>
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img
                                                                    src={emp.imageUrl}
                                                                    alt="Avatar"
                                                                    className="size-8 rounded-full border border-[#1F1F1F] object-cover"
                                                                    onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.firstName + ' ' + emp.lastName)}&background=ff7614&color=fff`; }}
                                                                />
                                                            </>
                                                        ) : (
                                                            <div className="size-8 rounded-full bg-[#1A1A1A] border border-[#1F1F1F] flex items-center justify-center text-[10px] font-bold text-[#8E8E8E]">
                                                                {(emp.firstName?.[0] || "") + (emp.lastName?.[0] || "")}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <p className="text-sm font-semibold text-white">{emp.firstName} {emp.lastName}</p>
                                                            <p className="text-[10px] text-[#8E8E8E] uppercase font-bold tracking-tighter">EMP-{emp.id.toString().padStart(5, '0').toUpperCase()}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-xs font-medium text-[#8E8E8E]">{record.date}</td>
                                                <td className="px-6 py-4 text-xs font-medium text-[#8E8E8E]">{emp.department || "N/A"}</td>
                                                <td className="px-6 py-4 text-xs font-bold text-white tracking-widest">{record.checkIn || "—"}</td>
                                                <td className="px-6 py-4 text-xs font-bold text-white tracking-widest">{record.checkOut || "—"}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${record.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                                                            record.status === 'Absent' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                                                                'bg-[#FF7615]/10 text-[#FF7615] border border-[#FF7615]/20'
                                                        }`}>
                                                        {record.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </section>
                </div>
            </main>

            {/* Leave Modal */}
            {showLeaveModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <main className="w-full max-w-sm bg-[#121212] border border-white/10 rounded-2xl shadow-2xl p-6">
                        <header className="mb-6">
                            <h2 className="text-xl font-black text-white italic tracking-tighter">SUBMIT LEAVE</h2>
                            <p className="text-slate-500 text-xs mt-1 uppercase tracking-widest">Employee Absence Request</p>
                        </header>

                        <form onSubmit={handleLeaveSubmit} className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Leave Type</label>
                                <select
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#19A4FF]/50 transition-all"
                                    value={leaveType}
                                    onChange={(e) => setLeaveType(e.target.value)}
                                    required
                                    title="Leave Type"
                                >
                                    <option value="">Select Type</option>
                                    <option value="Casual">Casual Leave</option>
                                    <option value="Sick">Sick Leave</option>
                                    <option value="Annual">Annual Leave</option>
                                    <option value="Custom">Other (Specify)</option>
                                </select>
                            </div>

                            {leaveType === "Custom" && (
                                <input
                                    type="text"
                                    placeholder="Enter custom leave type..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#19A4FF]/50 transition-all"
                                    value={customLeaveType}
                                    onChange={(e) => setCustomLeaveType(e.target.value)}
                                    required
                                />
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Start Date</label>
                                    <input
                                        type="date"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#19A4FF]/50 transition-all color-scheme-dark"
                                        value={leaveStartDate}
                                        onChange={(e) => setLeaveStartDate(e.target.value)}
                                        required
                                        title="Start Date"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">End Date</label>
                                    <input
                                        type="date"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#19A4FF]/50 transition-all color-scheme-dark"
                                        value={leaveEndDate}
                                        onChange={(e) => setLeaveEndDate(e.target.value)}
                                        required
                                        title="End Date"
                                    />
                                </div>
                            </div>

                            <textarea
                                placeholder="State reason for leave..."
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#19A4FF]/50 transition-all resize-none"
                                rows={3}
                                value={leaveReason}
                                onChange={(e) => setLeaveReason(e.target.value)}
                            ></textarea>

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowLeaveModal(false)} className="flex-1 py-3 text-xs font-black uppercase tracking-widest text-[#8E8E8E] hover:text-white transition-colors">Discard</button>
                                <button type="submit" disabled={isSubmittingLeave} className="flex-2 px-8 py-3 bg-[#FF7615] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-[#FF7615]/20 hover:scale-[1.02] transition-all">
                                    {isSubmittingLeave ? 'Processing...' : 'Submit Request'}
                                </button>
                            </div>
                        </form>
                    </main>
                </div>
            )}

            {/* Holiday Modal */}
            {showHolidayModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <main className="w-full max-w-sm bg-[#121212] border border-white/10 rounded-2xl shadow-2xl p-6">
                        <header className="mb-6">
                            <h2 className="text-xl font-black text-white italic tracking-tighter">ADD HOLIDAY</h2>
                            <p className="text-slate-500 text-xs mt-1 uppercase tracking-widest">Schedule Global Weekend/Off-Day</p>
                        </header>

                        <form onSubmit={handleHolidaySubmit} className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Holiday Title</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Eid-ul-Fitr, Independence Day"
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-500/50 transition-all"
                                    value={holidayName}
                                    onChange={(e) => setHolidayName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Start Date</label>
                                    <input
                                        type="date"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-500/50 transition-all color-scheme-dark"
                                        value={holidayStartDate}
                                        onChange={(e) => setHolidayStartDate(e.target.value)}
                                        required
                                        title="Holiday Start Date"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">End Date</label>
                                    <input
                                        type="date"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-500/50 transition-all color-scheme-dark"
                                        value={holidayEndDate}
                                        onChange={(e) => setHolidayEndDate(e.target.value)}
                                        required
                                        title="Holiday End Date"
                                    />
                                </div>
                            </div>

                            <textarea
                                placeholder="Notes about this holiday..."
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-500/50 transition-all resize-none"
                                rows={3}
                                value={holidayDescription}
                                onChange={(e) => setHolidayDescription(e.target.value)}
                            ></textarea>

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowHolidayModal(false)} className="flex-1 py-3 text-xs font-black uppercase tracking-widest text-[#8E8E8E] hover:text-white transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmittingHoliday} className="flex-2 px-8 py-3 bg-amber-500 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-amber-500/20 hover:scale-[1.02] transition-all">
                                    {isSubmittingHoliday ? 'Booking...' : 'Fix Holiday'}
                                </button>
                            </div>
                        </form>
                    </main>
                </div>
            )}

            {/* Check-Out Modal */}
            {showCheckoutModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <main className="w-full max-w-sm">
                        <section className="bg-[#121212] border border-white/5 rounded-2xl shadow-2xl p-6">
                            <header className="mb-6">
                                <h1 className="text-xl font-bold text-white mb-2">Check Out Employee</h1>
                                <p className="text-[#8E8E8E] text-xs">Choose a quick action or specify time.</p>
                            </header>

                            <div className="space-y-3">
                                {/* Quick Selection Buttons */}
                                <button
                                    onClick={() => handleCheckOut("05:00 PM")}
                                    disabled={isSubmittingCheckout}
                                    className="w-full py-4 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between px-4 hover:bg-white/10 hover:border-[#19A4FF]/50 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="size-10 bg-[#19A4FF]/10 rounded-lg flex items-center justify-center text-[#19A4FF]">
                                            <span className="material-symbols-outlined">schedule</span>
                                        </div>
                                        <div className="text-left">
                                            <p className="text-sm font-bold text-white">Standard Check-Out</p>
                                            <p className="text-[10px] text-[#8E8E8E] uppercase tracking-wider">05:00 PM</p>
                                        </div>
                                    </div>
                                    <span className="material-symbols-outlined text-[#8E8E8E] group-hover:text-white transition-colors">chevron_right</span>
                                </button>

                                <button
                                    onClick={() => handleCheckOut("06:00 PM")}
                                    disabled={isSubmittingCheckout}
                                    className="w-full py-4 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between px-4 hover:bg-white/10 hover:border-[#FF7615]/50 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="size-10 bg-[#FF7615]/10 rounded-lg flex items-center justify-center text-[#FF7615]">
                                            <span className="material-symbols-outlined">done_all</span>
                                        </div>
                                        <div className="text-left">
                                            <p className="text-sm font-bold text-white">Late Shift / Default</p>
                                            <p className="text-[10px] text-[#8E8E8E] uppercase tracking-wider">06:00 PM</p>
                                        </div>
                                    </div>
                                    <span className="material-symbols-outlined text-[#8E8E8E] group-hover:text-white transition-colors">chevron_right</span>
                                </button>

                                <button
                                    onClick={() => handleCheckOut(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }), true)}
                                    disabled={isSubmittingCheckout}
                                    className="w-full py-4 bg-[#FF7615]/5 border border-[#FF7615]/20 rounded-xl flex items-center justify-between px-4 hover:bg-[#FF7615]/10 hover:border-[#FF7615]/40 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="size-10 bg-[#FF7615]/20 rounded-lg flex items-center justify-center text-[#FF7615]">
                                            <span className="material-symbols-outlined">event_busy</span>
                                        </div>
                                        <div className="text-left">
                                            <p className="text-sm font-bold text-white">Mark as Half Leave</p>
                                            <p className="text-[10px] text-[#FF7615]/70 uppercase tracking-wider">Check-Out Now & Record Leave</p>
                                        </div>
                                    </div>
                                    <span className="material-symbols-outlined text-[#FF7615] group-hover:scale-110 transition-transform">bolt</span>
                                </button>

                                <div className="py-2">
                                    <button
                                        onClick={() => setShowCustomTime(!showCustomTime)}
                                        className="w-full flex items-center justify-center gap-2 text-[10px] font-bold text-[#8E8E8E] uppercase tracking-widest hover:text-white transition-colors"
                                    >
                                        {showCustomTime ? "Hide Custom Options" : "More Options / Custom Time"}
                                        <span className={`material-symbols-outlined text-[14px] transition-transform ${showCustomTime ? "rotate-180" : ""}`}>expand_more</span>
                                    </button>
                                </div>

                                {showCustomTime && (
                                    <div className="space-y-4 pt-2 border-t border-white/5 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div>
                                            <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider" htmlFor="checkout-time-select">Custom Check-Out Time</label>
                                            <select
                                                id="checkout-time-select"
                                                className="w-full bg-[#1A1A1A] border border-white/10 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#FF7615] transition-all"
                                                value={checkoutTime}
                                                onChange={(e) => setCheckoutTime(e.target.value)}
                                                title="Select check-out time"
                                            >
                                                <option value="04:00 PM">04:00 PM</option>
                                                <option value="05:00 PM">05:00 PM</option>
                                                <option value="06:00 PM">06:00 PM</option>
                                                <option value="07:00 PM">07:00 PM</option>
                                                <option value="08:00 PM">08:00 PM</option>
                                            </select>
                                        </div>

                                        <label className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-lg cursor-pointer hover:bg-white/10 transition-colors">
                                            <input
                                                type="checkbox"
                                                className="size-4 rounded border-white/20 bg-transparent text-[#FF7615] focus:ring-[#FF7615]"
                                                checked={isHalfDay}
                                                onChange={(e) => setIsHalfDay(e.target.checked)}
                                            />
                                            <div>
                                                <p className="text-sm font-medium text-white">Force Half Leave</p>
                                                <p className="text-xs text-[#8E8E8E]">Manually override status</p>
                                            </div>
                                        </label>

                                        <button
                                            onClick={() => handleCheckOut()}
                                            disabled={isSubmittingCheckout}
                                            className={`w-full py-3 bg-white/10 text-white rounded-lg text-sm font-bold hover:bg-[#FF7615] transition-all group flex items-center justify-center gap-2 ${isSubmittingCheckout ? 'opacity-50' : ''}`}
                                        >
                                            {isSubmittingCheckout ? 'Processing...' : 'Confirm Custom Check-Out'}
                                            <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                        </button>
                                    </div>
                                )}

                                {!showCustomTime && (
                                    <div className="pt-4 flex justify-center">
                                        <button
                                            onClick={() => setShowCheckoutModal(false)}
                                            className="text-xs font-medium text-slate-500 hover:text-white transition-colors"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </div>
                        </section>
                    </main>
                </div>
            )}

            <style jsx global>{`
                .color-scheme-dark {
                    color-scheme: dark;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.2);
                    border-radius: 10px;
                }
            `}</style>
        </div>
    );
}
