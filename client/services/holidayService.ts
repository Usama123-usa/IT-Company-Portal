import api from './api';

export interface Holiday {
    id: number;
    holiday_name: string;
    start_date: string;
    end_date: string;
    description: string;
}

export const holidayService = {
    getAllHolidays: async (): Promise<Holiday[]> => {
        const response = await api.get('/holidays');
        return response.data;
    },
    createHoliday: async (data: Partial<Holiday>): Promise<Holiday> => {
        const response = await api.post('/holidays', data);
        return response.data;
    },
    deleteHoliday: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/holidays/${id}`);
        return response.data;
    }
};
