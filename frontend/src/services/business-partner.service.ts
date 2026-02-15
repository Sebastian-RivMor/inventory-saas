import api from './api';

export interface BusinessPartner {
    id: string;
    name: string;
    taxId: string; // RUC/DNI
    type: 'CUSTOMER' | 'SUPPLIER';
    email?: string;
    phone?: string;
    address?: string;
}

export const BusinessPartnerService = {
    getAll: async (companyId: string, type?: 'CUSTOMER' | 'SUPPLIER'): Promise<BusinessPartner[]> => {
        let url = `/business-partners?companyId=${companyId}`;
        if (type) {
            url += `&type=${type}`;
        }
        const response = await api.get(url);
        return response.data;
    },

    create: async (companyId: string, data: any) => {
        const response = await api.post('/business-partners', { ...data, companyId });
        return response.data;
    }
};
