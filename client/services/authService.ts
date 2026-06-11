import api from './api';

export const authService = {
    login: async (credentials: any) => {
        const response = await api.post('/auth/login', credentials);
        return response.data;
    },
    verify: async () => {
        const response = await api.get('/auth/verify');
        return response.data;
    }
};
