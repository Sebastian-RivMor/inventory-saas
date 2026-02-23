import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) { }

  async searchGlobal(query: string, companyId: string) {
    if (!query || query.length < 2) return { products: [], orders: [], partners: [] };

    const [products, orders, partners] = await Promise.all([
      // 1. Buscar en Productos (Nombre o SKU)
      this.prisma.product.findMany({
        where: {
          companyId,
          OR: [
            { description: { contains: query, mode: 'insensitive' } },
            { skuCode: { contains: query, mode: 'insensitive' } }
          ]
        },
        include: {
          movements: {
            take: 3,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true } } }
          },
          _count: {
            select: { movements: true }
          }
        },
        take: 5
      }),
      // 2. Buscar en Órdenes (Número de Orden)
      this.prisma.order.findMany({
        where: {
          companyId,
          orderNumber: { contains: query, mode: 'insensitive' }
        },
        take: 5
      }),
      // 3. Buscar Socios/Proveedores (Nombre o Email)
      this.prisma.businessPartner.findMany({
        where: {
          companyId,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } }
          ]
        },
        take: 5
      })
    ]);

    return { products, orders, partners };
  }
}