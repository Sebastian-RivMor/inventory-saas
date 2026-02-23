import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { PrismaService } from '../prisma.service';

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) { }

  async create(createOrderDto: CreateOrderDto) {
    const { items, ...orderData } = createOrderDto;

    // Calculamos el total de dinero sumando todos los items
    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    // Generamos un número de orden "bonito" (Simulado por ahora con fecha)
    const orderNumber = `${orderData.type === 'PURCHASE' ? 'OC' : 'PV'}-${Date.now().toString().slice(-6)}`;

    // Transacción: Creamos la Cabecera y los Detalles al mismo tiempo
    return await this.prisma.order.create({
      data: {
        orderNumber: orderNumber,
        type: orderData.type,
        status: 'PENDING', // Nace pendiente
        totalAmount: totalAmount,
        companyId: orderData.companyId,
        userId: orderData.userId,
        businessPartnerId: orderData.businessPartnerId,
        expectedDate: (orderData.expectedDate && orderData.expectedDate.trim() !== "") ? new Date(orderData.expectedDate) : null,
        // Aquí insertamos la lista de productos
        items: {
          create: items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price
          }))
        }
      },
      include: { items: true } // Para que la respuesta incluya los items creados
    });
  }

  // Listar todas las órdenes de una empresa
  async findAll(companyId: string) {
    return await this.prisma.order.findMany({
      where: { companyId },
      include: { businessPartner: true, items: true },
      orderBy: { date: 'desc' }
    });
  }

  findOne(id: number) { return `This action returns a #${id} order`; }
  update(id: number, updateDto: any) { return `This action updates a #${id} order`; }
  remove(id: number) { return `This action removes a #${id} order`; }
}