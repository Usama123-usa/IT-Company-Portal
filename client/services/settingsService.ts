import api from './api';

export const settingsService = {
    getSettings: async () => {
        const response = await api.get('/settings');
        return response.data;
    },
    updateSettings: async (data: any) => {
        const response = await api.put('/settings', data);
        return response.data;
    },
    sendTestEmail: async (to: string) => {
        const response = await api.post('/settings/test-email', { to });
        return response.data;
    }
};
