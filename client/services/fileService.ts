import api from './api';

export const fileService = {
    upload: async (formData: FormData) => {
        const response = await api.post('/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    }
};
