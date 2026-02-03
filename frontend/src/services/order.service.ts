import api from './api';
import { COMPANY_ID, USER_ID } from '../lib/constants';

export interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  price: number;
  productId: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  date: string;
  totalAmount: number;
  items: OrderItem[];
}

export const OrderService = {
  // Obtener todas las órdenes (Llama al backend)
  getAll: async (): Promise<Order[]> => {
    const response = await api.get(`/orders?companyId=${COMPANY_ID}`);
    return response.data;
  },

  // Función para realizar el ingreso (MIGO)
  registerEntry: async (orderId: string, productId: string, qty: number, location: string, expiry: string) => {
    const payload = {
      companyId: COMPANY_ID,
      userId: USER_ID,
      productId: productId,
      quantity: Number(qty),
      location: location,
      orderId: orderId,
      expiryDate: expiry,
      unitPrice: 0 
    };
    
    const response = await api.post('/inventory/entry', payload);
    return response.data;
  }
};