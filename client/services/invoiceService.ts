import api from './api';
import { FinanceFilterParams } from './financeService';

export interface InvoiceLineItem {
    description: string;
    qty: number;
    amount: number;
}

export interface Invoice {
    id: number;
    clientName: string;
    invoiceNumber: string;
    billingAddress: string;
    issueDate: string;
    dueDate: string;
    totalAmount: number;
    pkrAmount?: number;
    exchangeRate?: number;
    originalAmount?: number;
    currency: string;
    taxAmount?: number;
    status: string;
    lineItems?: InvoiceLineItem[];
    createdAt: string;
    isScheduled?: boolean;
    scheduledDate?: string;
    isRecurring?: boolean;
    recurringInterval?: string;
    recipientEmail?: string;
    emailSentStatus?: string;
    reminderSentStatus?: string;
    lastEmailSentDate?: string;
}

export const invoiceService = {
    getAllInvoices: async (params?: FinanceFilterParams): Promise<Invoice[]> => {
        const response = await api.get('/finance/invoices', { params });
        return response.data;
    },
    getNextInvoiceNumber: async (): Promise<{ nextNumber: string }> => {
        const response = await api.get('/finance/invoices/next-number');
        return response.data;
    },
    createInvoice: async (data: Partial<Invoice>): Promise<Invoice> => {
        const response = await api.post('/finance/invoices', data);
        return response.data;
    },
    updateInvoice: async (id: number, data: Partial<Invoice>): Promise<Invoice> => {
        const response = await api.put(`/finance/invoices/${id}`, data);
        return response.data;
    },
    patchInvoice: async (id: number, data: Partial<Invoice>): Promise<Invoice> => {
        const response = await api.patch(`/finance/invoices/${id}`, data);
        return response.data;
    },
    deleteInvoice: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/finance/invoices/${id}`);
        return response.data;
    }
};
