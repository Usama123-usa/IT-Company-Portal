import api from './api';

export interface Client {
    id: number;
    clientName: string;
    companyName?: string;
    email?: string;
    phone?: string;
    alternatePhone?: string;
    fullAddress?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    website?: string;
    clientType?: string;
    status?: string;
    currency?: string;
    paymentTerms?: string;
}

export const clientService = {
    getAllClients: async (): Promise<Client[]> => {
        const response = await api.get('/clients');
        return response.data;
    },
    getClientById: async (id: number): Promise<Client> => {
        const response = await api.get(`/clients/${id}`);
        return response.data;
    },
    createClient: async (data: Partial<Client>): Promise<Client> => {
        const response = await api.post('/clients', data);
        return response.data;
    },
    updateClient: async (id: number, data: Partial<Client>): Promise<Client> => {
        const response = await api.put(`/clients/${id}`, data);
        return response.data;
    },
    deleteClient: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/clients/${id}`);
        return response.data;
    }
};
