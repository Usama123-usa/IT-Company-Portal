import api from './api';

export interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    name: string;
    email: string;
    phone: string;
    gender: string;
    role: string;
    department: string;
    status: "Active" | "On Leave" | "Inactive";
    imageUrl: string;
    hireDate?: string;
    workLocation: string;
    bankName?: string;
    accountNumber?: string;
    iban?: string;
    baseSalary?: number;
    currency: string;
    payFrequency: string;
    contractStartDate?: string;
    contractEndDate?: string;
    contractType: string;
    cnicNumber?: string;
    cnicFile?: string;
    contractFile?: string;
    address?: string;
    city?: string;
    zipCode?: string;
    country?: string;
    dateOfBirth?: string;
    portalAccess: boolean;
    managerPermissions: boolean;
    employee_id?: string;
}

export const employeeService = {
    getAllEmployees: async (): Promise<Employee[]> => {
        const response = await api.get('/employees');
        return response.data;
    },
    getEmployeeById: async (id: number): Promise<Employee> => {
        const response = await api.get(`/employees/${id}`);
        return response.data;
    },
    createEmployee: async (data: Partial<Employee>): Promise<Employee> => {
        const response = await api.post('/employees', data);
        return response.data;
    },
    updateEmployee: async (id: number, data: Partial<Employee>): Promise<Employee> => {
        const response = await api.put(`/employees/${id}`, data);
        return response.data;
    },
    deleteEmployee: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/employees/${id}`);
        return response.data;
    }
};
