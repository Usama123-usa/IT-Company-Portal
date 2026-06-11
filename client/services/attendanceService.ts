import api from './api';
import { Employee } from './employeeService';

export interface AttendanceRecord {
    id: number;
    employeeId: number | Employee;
    date: string;
    checkIn: string | null;
    checkOut?: string | null;
    status: 'Present' | 'Absent' | 'Late' | 'Leave' | 'Half Leave';
}

export const attendanceService = {
    getAttendance: async (params?: { date?: string; startDate?: string; endDate?: string }): Promise<AttendanceRecord[]> => {
        const response = await api.get('/attendance', { params });
        return response.data;
    },
    markAttendance: async (data: { employeeId: string; status: string; date: string; checkIn: string | null }): Promise<AttendanceRecord> => {
        const response = await api.post('/attendance/mark', data);
        return response.data;
    },
    checkoutAttendance: async (data: { attendanceId: string; checkOutTime: string; isHalfDay: boolean }): Promise<AttendanceRecord> => {
        const response = await api.post('/attendance/checkout', data);
        return response.data;
    },
    applyLeave: async (data: { employeeId: string; leaveType: string; startDate: string; endDate: string; reason: string }): Promise<{ message: string }> => {
        const response = await api.post('/attendance/leave', data);
        return response.data;
    }
};
