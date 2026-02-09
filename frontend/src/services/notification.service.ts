import api from './api';
import { COMPANY_ID, USER_ID } from '../lib/constants';

export interface Notification {
  id: string;
  userId: string;
  companyId: string;
  type: string;
  message: string;
  isRead: boolean;
  relatedId?: string;
  createdAt: string; // ISO string
}

export const NotificationService = {
  getNotifications: async (unreadOnly: boolean = true): Promise<Notification[]> => {
    // Note: In a real app, userId would be dynamic from auth context
    const response = await api.get(`/notifications?userId=${USER_ID}&companyId=${COMPANY_ID}&unreadOnly=${unreadOnly}`);
    return response.data;
  },

  markNotificationAsRead: async (notificationId: string): Promise<Notification> => {
    // Note: In a real app, userId would be dynamic from auth context
    const response = await api.patch(`/notifications/${notificationId}/read?userId=${USER_ID}`);
    return response.data;
  },

  // Method to create a notification (useful for testing or direct client-side triggers if allowed)
  // createNotification: async (data: Omit<Notification, 'id' | 'isRead' | 'createdAt'>): Promise<Notification> => {
  //   const response = await api.post('/notifications', data);
  //   return response.data;
  // },
};
