import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

interface CreateNotificationData {
  userId: string;
  companyId: string;
  type: string;
  message: string;
  relatedId?: string;
}

@Injectable()
export class NotificationService {
  constructor(private prisma: PrismaService) {}

  async createNotification(data: CreateNotificationData) {
    return this.prisma.notification.create({ data });
  }

  async getNotifications(userId: string, companyId: string, unreadOnly: boolean = true) {
    return this.prisma.notification.findMany({
      where: {
        userId,
        companyId,
        ...(unreadOnly && { isRead: false }), // Conditionally add isRead filter
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 10, // Limit to 10 most recent notifications
    });
  }

  async markAsRead(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new NotFoundException('Notificación no encontrada.');
    }
    if (notification.userId !== userId) {
      throw new UnauthorizedException('No tiene permiso para modificar esta notificación.');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }
}
