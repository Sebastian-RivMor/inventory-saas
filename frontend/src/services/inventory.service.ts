import api from './api';
import { COMPANY_ID, USER_ID } from '../lib/constants';

// Definimos los tipos de datos para que TypeScript nos ayude (Intellisense)
export interface Batch {
  id: string;
  batchCode: string;
  quantity: number;
  unitPrice: number;
  expiryDate?: string;
  location?: string;
  movements?: { quantity: number | string }[]; // Para calcular salidas
}

export interface Product {
  id: string;
  skuCode: string;
  description: string;
  minStockLevel: number;
  maxStockLevel?: number;
  batches: Batch[];
  movements?: { quantity: number | string }[]; // Para calcular salidas totales
}

export const InventoryService = {
  // Función para traer todo el inventario de la empresa

  getAll: async (companyId: string): Promise<Product[]> => {
    const response = await api.get(`/inventory?companyId=${companyId}`);
    return response.data;
  },

  registerExit: async (companyId: string, skuCode: string, quantity: number, userId: string, clientData?: { name?: string, taxId?: string }) => {
    const payload = {
      companyId: companyId,
      userId: userId,
      skuCode: skuCode,
      quantity: Number(quantity),
      client: clientData?.name || "Cliente Mostrador",
      clientTaxId: clientData?.taxId
    };

    // Llamamos al endpoint "inteligente" que aplica FIFO
    const response = await api.post('/inventory/exit', payload);
    return response.data;
  },

  getInventoryValuation: async (companyId: string) => {
    const response = await api.get(`/inventory/valuation-report?companyId=${companyId}`);
    return response.data;
  },

  getMovementHistory: async (companyId: string) => {
    const response = await api.get(`/inventory/movements?companyId=${companyId}`);
    return response.data;
  },

  createProduct: async (companyId: string, product: any) => {
    const response = await api.post('/inventory/product', { ...product, companyId });
    return response.data;
  },

  updateProduct: async (id: string, product: any) => {
    const response = await api.patch(`/inventory/product/${id}`, product);
    return response.data;
  },

  updateBatchLocation: async (batchId: string, location: string) => {
    const response = await api.patch(`/inventory/batch/${batchId}/location`, { location });
    return response.data;
  },

  importCsv: async (companyId: string, formData: FormData) => {
    formData.append('companyId', companyId);
    const response = await api.post('/inventory/import-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  downloadInventoryExcel: async (companyId: string) => {
    const response = await api.get(`/inventory/export-excel?companyId=${companyId}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  downloadMovementsExcel: async (companyId: string) => {
    const response = await api.get(`/inventory/movements/export-excel?companyId=${companyId}`, {
      responseType: 'blob',
    });
    return response.data;
  }
};