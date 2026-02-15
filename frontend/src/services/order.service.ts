import api from './api';
import { BusinessPartner } from './business-partner.service';

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  product?: { // Optional because sometimes we might just send the ID in a DTO
    id: string;
    description: string;
    skuCode: string;
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  type: 'PURCHASE' | 'SALE';
  date: string;
  expectedDate?: string;
  totalAmount: number;
  businessPartnerId: string;
  businessPartner?: BusinessPartner;
  items: OrderItem[];
  companyId: string;
  userId: string;
}

export interface CreateOrderDto {
  companyId: string;
  userId: string;
  businessPartnerId: string;
  type: 'PURCHASE' | 'SALE';
  items: {
    productId: string;
    quantity: number;
    price: number;
  }[];
  expectedDate?: string;
}

export const OrderService = {
  // Obtener todas las órdenes (Llama al backend)
  getAll: async (companyId: string): Promise<Order[]> => {
    const response = await api.get(`/orders?companyId=${companyId}`);
    return response.data;
  },

  // Crear nueva orden
  create: async (data: CreateOrderDto): Promise<Order> => {
    const response = await api.post('/orders', data);
    return response.data;
  },

  // Función para realizar el ingreso (MIGO)
  registerEntry: async (companyId: string, userId: string, orderId: string, productId: string, qty: number, location: string, expiry: string) => {
    const payload = {
      companyId,
      userId,
      productId,
      quantity: Number(qty),
      location,
      orderId,
      expiryDate: expiry,
      unitPrice: 0 // El precio ya está en la orden, aquí registramos el movimiento físico
    };

    const response = await api.post('/inventory/entry', payload);
    return response.data;
  }
};