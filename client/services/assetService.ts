import api from './api';

export const assetService = {
    getCategories: async () => {
        const response = await api.get('/asset-categories');
        return response.data;
    },
    createCategory: async (data: any) => {
        const response = await api.post('/asset-categories', data);
        return response.data;
    },
    getSubcategories: async () => {
        const response = await api.get('/asset-subcategories');
        return response.data;
    },
    createSubcategory: async (data: any) => {
        const response = await api.post('/asset-subcategories', data);
        return response.data;
    },
    updateSubcategory: async (id: number, data: any) => {
        const response = await api.put(`/asset-subcategories/${id}`, data);
        return response.data;
    },
    deleteSubcategory: async (id: number) => {
        const response = await api.delete(`/asset-subcategories/${id}`);
        return response.data;
    },
    getAssets: async () => {
        const response = await api.get('/assets');
        return response.data;
    },
    createAsset: async (data: any) => {
        const response = await api.post('/assets', data);
        return response.data;
    },
    updateAsset: async (id: number, data: any) => {
        const response = await api.put(`/assets/${id}`, data);
        return response.data;
    },
    deleteAsset: async (id: number) => {
        const response = await api.delete(`/assets/${id}`);
        return response.data;
    }
};
