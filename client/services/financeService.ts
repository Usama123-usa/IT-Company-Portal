import api from './api';

export interface Transaction {
    id: number;
    amount: number;
    description: string;
    date: string;
    invoiceReference?: string;
    categoryId: number | { id: number; name: string; mainType: string };
    subcategoryId: number | { id: number; name: string };
    createdBy: string;
    isScheduled?: boolean;
    scheduledDate?: string;
    isRecurring?: boolean;
    recurringInterval?: string;
    recipientEmail?: string;
    emailSentStatus?: string;
    lastEmailSentDate?: string;
    mainType?: string;
    units?: number;
}

export interface Subcategory {
    id: number;
    name: string;
    categoryId: number;
    total?: number;
    entries?: Transaction[];
}

export interface Category {
    id: number;
    name: string;
    mainType: string;
    total?: number;
    subcategories?: Subcategory[];
}

export interface FinanceTrend {
    name: string;
    Revenue: number;
    Expenses: number;
    Profit: number;
}

export interface FinanceSummary {
    Assets: number;
    Liabilities: number;
    Expenses: number;
    Revenue: number;
    Equity: number;
    Invoice: number;
    InvoiceCount: number;
    TotalSalaries: number;
    NetProfit: number;
}

export interface FinanceFilterParams {
    mainType?: string;
    filter?: string;
    from?: string;
    to?: string;
    startDate?: string;
    endDate?: string;
    categoryId?: number;
    subcategoryId?: number;
    months?: number;
}

export const financeService = {
    getCategories: async (mainType?: string): Promise<Category[]> => {
        const response = await api.get('/finance/categories', { params: { mainType } });
        return response.data;
    },
    createCategory: async (data: Partial<Category>): Promise<Category> => {
        const response = await api.post('/finance/categories', data);
        return response.data;
    },
    deleteCategory: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/finance/categories/${id}`);
        return response.data;
    },
    getSubcategories: async (categoryId?: number): Promise<Subcategory[]> => {
        const response = await api.get('/finance/subcategories', { params: { categoryId } });
        return response.data;
    },
    createSubcategory: async (data: Partial<Subcategory>): Promise<Subcategory> => {
        const response = await api.post('/finance/subcategories', data);
        return response.data;
    },
    deleteSubcategory: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/finance/subcategories/${id}`);
        return response.data;
    },
    getTransactions: async (params: FinanceFilterParams): Promise<Transaction[]> => {
        const response = await api.get('/finance/transactions', { params });
        return response.data;
    },
    createTransaction: async (data: Partial<Transaction>): Promise<Transaction> => {
        const response = await api.post('/finance/transactions', data);
        return response.data;
    },
    updateTransaction: async (id: number, data: Partial<Transaction>): Promise<Transaction> => {
        const response = await api.put(`/finance/transactions/${id}`, data);
        return response.data;
    },
    deleteTransaction: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/finance/transactions/${id}`);
        return response.data;
    },
    getSummary: async (params?: FinanceFilterParams): Promise<FinanceSummary> => {
        const response = await api.get('/finance/summary', { params });
        return response.data;
    },
    getHierarchy: async (params?: FinanceFilterParams): Promise<Category[]> => {
        const response = await api.get('/finance/hierarchy', { params });
        return response.data;
    },
    getTrends: async (params?: { months?: number; period?: string }): Promise<FinanceTrend[]> => {
        const response = await api.get('/finance/trends', { params });
        return response.data;
    },
    getEntries: async (params?: FinanceFilterParams): Promise<Transaction[]> => {
        const response = await api.get('/finance/entries', { params });
        return response.data;
    },
    createEntry: async (data: Partial<Transaction>): Promise<Transaction> => {
        const response = await api.post('/finance/entries', data);
        return response.data;
    },
    updateEntry: async (id: number, data: Partial<Transaction>): Promise<Transaction> => {
        const response = await api.patch(`/finance/entries/${id}`, data);
        return response.data;
    },
    deleteEntry: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/finance/entries/${id}`);
        return response.data;
    }
};
