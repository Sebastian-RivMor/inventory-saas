import { Controller, Get, Patch, Param, Query } from '@nestjs/common';
import { NotificationService } from './notification.service';

@Controller('notifications') // Changed from 'notification' to 'notifications' for RESTful consistency
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  findAll(
    @Query('userId') userId: string,
    @Query('companyId') companyId: string,
    @Query('unreadOnly') unreadOnly: string = 'true', // 'true' | 'false'
  ) {
    const isUnreadOnly = unreadOnly === 'true';
    return this.notificationService.getNotifications(userId, companyId, isUnreadOnly);
  }

  @Patch(':id/read')
  markAsRead(
    @Param('id') notificationId: string,
    @Query('userId') userId: string, // In a real app, this would come from the authenticated user
  ) {
    return this.notificationService.markAsRead(notificationId, userId);
  }
}
