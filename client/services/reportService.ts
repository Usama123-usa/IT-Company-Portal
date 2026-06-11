import api from './api';

export const reportService = {
    getAttendanceReport: async (params: any) => {
        const response = await api.get('/reports/attendance', { params });
        return response.data;
    }
};
