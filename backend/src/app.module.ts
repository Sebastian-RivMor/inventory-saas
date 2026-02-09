import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; // <--- 1. Importar esto
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma.service';
import { InventoryModule } from './inventory/inventory.module';
import { BusinessPartnerModule } from './business-partner/business-partner.module';
import { OrderModule } from './order/order.module';
import { NotificationModule } from './notification/notification.module';

@Module({
  imports: [
    // 2. Agregar esta línea al inicio de imports. 
    // isGlobal: true hace que el .env esté disponible en toda la app.
    ConfigModule.forRoot({ isGlobal: true }), 
    
    InventoryModule, BusinessPartnerModule, OrderModule, NotificationModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}