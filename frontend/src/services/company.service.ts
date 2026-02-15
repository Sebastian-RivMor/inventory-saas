
import api from './api';

export interface Company {
    id: string;
    name: string;
    taxId: string;
    valuationMethod: 'PEPS' | 'UEPS' | 'PROMEDIO';
}

export const CompanyService = {
    getOne: async (id: string): Promise<Company> => {
        const response = await api.get(`/company/${id}`);
        return response.data;
    },

    update: async (id: string, data: Partial<Company>) => {
        const response = await api.patch(`/company/${id}`, data);
        return response.data;
    },
};
