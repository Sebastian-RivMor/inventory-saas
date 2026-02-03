import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { RegisterEntryDto } from './dto/register-entry.dto'; // <--- OJO: Usamos el nuevo
import { CreateExitDto } from './dto/create-exit.dto';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  // --- MIGO: Entrada de Mercancía (Nivel SAP) ---
  // Esta versión recibe el DTO nuevo con 'orderId' y valida la compra
  async registerEntry(dto: RegisterEntryDto) {
    // 1. Verificar si el producto existe
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product) throw new BadRequestException('Producto no encontrado');

    // 2. Validación de Orden de Compra (Si viene en el DTO)
    if (dto.orderId) {
      const order = await this.prisma.order.findUnique({
        where: { id: dto.orderId },
        include: { items: true }
      });

      if (!order) throw new BadRequestException('Orden de Compra no encontrada');
      if (order.status === 'COMPLETED') throw new BadRequestException('Esta orden ya fue cerrada');
      
      const itemInOrder = order.items.find(item => item.productId === dto.productId);
      if (!itemInOrder) throw new BadRequestException('Este producto no pertenece a la Orden indicada');
    }

    // 3. Crear el Lote (Batch)
    const batchCode = `LOTE-${Date.now()}`;
    
    const newBatch = await this.prisma.batch.create({
      data: {
        batchCode: batchCode,
        quantity: dto.quantity,
        initialQuantity: dto.quantity,
        productId: dto.productId,
        companyId: dto.companyId,
        unitPrice: dto.unitPrice || 0,
        totalPrice: (dto.unitPrice || 0) * dto.quantity,
        location: dto.location || 'RECEPCION',
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
      },
    });

    // 4. Registrar el Movimiento
    const movement = await this.prisma.movement.create({
      data: {
        type: 'INGRESO',
        quantity: dto.quantity,
        productId: dto.productId,
        batchId: newBatch.id,
        companyId: dto.companyId,
        userId: dto.userId,
        orderId: dto.orderId || null,
      },
    });

    // 5. Cerrar Orden si corresponde
    if (dto.orderId) {
      await this.prisma.order.update({
        where: { id: dto.orderId },
        data: { status: 'COMPLETED' }
      });
    }

    return { 
      message: 'Recepción Exitosa (MIGO 101)', 
      batch: newBatch, 
      movement 
    };
  }

  // --- Salida de Mercancía (FIFO / PEPS) ---
  async registerExit(dto: CreateExitDto) {
    // Buscamos el producto por SKU (tal como lo tenías antes)
    const product = await this.prisma.product.findUnique({
      where: { companyId_skuCode: { companyId: dto.companyId, skuCode: dto.skuCode } },
      include: { batches: { orderBy: { entryDate: 'asc' } } } // FIFO: Primero lo más viejo
    });

    if (!product) throw new BadRequestException('Producto no encontrado');

    let remainingQty = dto.quantity;
    const movements: any[] = [];

    // Validar stock total primero
    const totalStock = product.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
    if (totalStock < dto.quantity) {
      throw new BadRequestException(`Stock insuficiente. Tienes ${totalStock}, pides ${dto.quantity}`);
    }

    // Recorrer lotes (FIFO)
    for (const batch of product.batches) {
      if (remainingQty <= 0) break;
      if (Number(batch.quantity) <= 0) continue;

      const takeQty = Math.min(Number(batch.quantity), remainingQty);

      // Actualizar Lote
      await this.prisma.batch.update({
        where: { id: batch.id },
        data: { quantity: Number(batch.quantity) - takeQty }
      });

      // Crear Movimiento
      const mov = await this.prisma.movement.create({
        data: {
          type: 'SALIDA',
          quantity: takeQty,
          productId: product.id,
          batchId: batch.id,
          companyId: dto.companyId,
          userId: dto.userId,
          client: dto.client || 'Venta Mostrador'
        }
      });
      
      movements.push(mov);
      remainingQty -= takeQty;
    }

    return { message: 'Salida exitosa (FIFO)', movements };
  }

  // --- Reporte: Listar Productos (ESTA ERA LA QUE FALTABA) ---
  async findAllProducts(companyId: string) {
    return await this.prisma.product.findMany({
      where: { companyId },
      include: {
        batches: {
          where: { quantity: { gt: 0 } } // Solo lotes con stock > 0
        }
      }
    });
  }
}