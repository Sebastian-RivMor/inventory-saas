import { Module, forwardRef } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { PrismaService } from '../prisma.service';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [forwardRef(() => NotificationModule)], // Handle circular dependency
  controllers: [InventoryController],
  providers: [InventoryService, PrismaService],
  exports: [InventoryService], // Export service for use in other modules
})
export class InventoryModule {}