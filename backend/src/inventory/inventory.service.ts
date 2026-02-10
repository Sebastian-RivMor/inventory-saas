import { Injectable, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { RegisterEntryDto } from './dto/register-entry.dto';
import { CreateExitDto } from './dto/create-exit.dto';
import { NotificationService } from '../notification/notification.service'; // Import NotificationService
import { Prisma } from '@prisma/client'; // Import Prisma for Decimal type
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import * as fs from 'fs';
import csv from 'csv-parser';


@Injectable()
export class InventoryService {
  constructor(
    private prisma: PrismaService,
    // Use forwardRef to avoid circular dependency issues if NotificationService ever needs InventoryService
    @Inject(forwardRef(() => NotificationService))
    private notificationService: NotificationService
  ) {}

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

    // Check stock levels after the transaction
    await this.checkStockLevelsAndNotify(dto.productId, dto.companyId, dto.userId);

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
    
    // Check stock levels after the transaction
    await this.checkStockLevelsAndNotify(product.id, dto.companyId, dto.userId);

    return { message: 'Salida exitosa (FIFO)', movements };
  }

  // --- Reporte: Listar Productos ---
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

  // Helper para escapar valores CSV
  private escapeCsvValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }
    let stringValue = String(value);
    if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  }

  // --- Exportar Inventario a CSV ---
  async exportInventoryToCsv(companyId: string): Promise<string> {
    const products = await this.findAllProducts(companyId);

    const headers = [
      'product_id',
      'product_sku',
      'product_description',
      'batch_id',
      'batch_code',
      'batch_quantity',
      'batch_unitPrice',
      'batch_totalPrice',
      'batch_location',
      'batch_entryDate',
      'batch_expiryDate',
      'company_id',
    ];

    const csvRows: string[] = [];
    csvRows.push(headers.map(this.escapeCsvValue).join(',')); // Añadir cabecera

    products.forEach(product => {
      if (product.batches && product.batches.length > 0) {
        product.batches.forEach(batch => {
          const row = [
            product.id,
            product.skuCode,
            product.description,
            batch.id,
            batch.batchCode,
            batch.quantity,
            batch.unitPrice,
            new Prisma.Decimal(Number(batch.quantity) * Number(batch.unitPrice)), // Calculate total price using Prisma.Decimal
            batch.location,
            batch.entryDate ? batch.entryDate.toISOString() : '', // Format date
            batch.expiryDate ? batch.expiryDate.toISOString() : '', // Format date
            product.companyId,
          ];
          csvRows.push(row.map(this.escapeCsvValue).join(','));
        });
      } else {
        // Handle products without batches (e.g., if quantity is 0 or no batches yet)
        const row = [
          product.id,
          product.skuCode,
          product.description,
          '', // batch_id
          '', // batch_code
          0,  // batch_quantity
          0,  // batch_unitPrice
          0,  // batch_totalPrice
          '', // batch_location
          '', // batch_entryDate
          '', // batch_expiryDate
          product.companyId,
        ];
        csvRows.push(row.map(this.escapeCsvValue).join(','));
      }
    });

    return csvRows.join('\n');
  }

  private async checkStockLevelsAndNotify(productId: string, companyId: string, currentUserId: string) {
    // Ensure product is fetched with minStockLevel and maxStockLevel
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { batches: true },
    });

    if (!product) return;

    // Use Number() to convert Decimal to number for arithmetic comparison
    const totalStock = product.batches.reduce(
      (sum, batch) => sum + Number(batch.quantity),
      0,
    );

    // Check for minimum stock breach
    if (product.minStockLevel > 0 && totalStock < product.minStockLevel) {
      await this.notificationService.createNotification({
        companyId,
        userId: currentUserId,
        type: 'STOCK_ALERT_MIN',
        message: `Alerta: Stock de '${product.description}' (${product.skuCode}) ha caído por debajo del mínimo (${totalStock} / ${product.minStockLevel}).`,
        relatedId: productId,
      });
    }

    // Check for maximum stock breach
    if (product.maxStockLevel !== null && totalStock > product.maxStockLevel) { // Check for null before comparison
      await this.notificationService.createNotification({
        companyId,
        userId: currentUserId,
        type: 'STOCK_ALERT_MAX',
        message: `Alerta: Stock de '${product.description}' (${product.skuCode}) ha superado el máximo (${totalStock} / ${product.maxStockLevel}).`,
        relatedId: productId,
      });
    }
  }

  // --- Reporte: Historial de Movimientos ---
  async getMovementHistory(companyId: string, productId?: string, batchId?: string) {
    const whereClause: Prisma.MovementWhereInput = { companyId };

    if (productId) {
      whereClause.productId = productId;
    }
    if (batchId) {
      whereClause.batchId = batchId;
    }

    return await this.prisma.movement.findMany({
      where: whereClause,
      include: {
        product: true,
        batch: true,
        user: true, // Include user who performed the movement
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // --- Reporte: Valoración de Inventario ---
  async getInventoryValuation(companyId: string, productId?: string, location?: string) {
    const productWhereClause: Prisma.ProductWhereInput = { companyId };
    if (productId) {
      productWhereClause.id = productId;
    }

    const products = await this.prisma.product.findMany({
      where: productWhereClause,
      include: {
        batches: {
          where: {
            quantity: { gt: 0 },
            ...(location && { location }), // Conditionally filter by location
          },
        },
      },
    });

    const valuationReport = products.map((product) => {
      let totalQuantity = new Prisma.Decimal(0);
      let totalValue = new Prisma.Decimal(0);

      product.batches.forEach((batch) => {
        totalQuantity = totalQuantity.plus(batch.quantity);
        // Improve: Calculate value based on CURRENT quantity * unitPrice
        const batchValue = batch.quantity.times(batch.unitPrice);
        totalValue = totalValue.plus(batchValue);
      });

      return {
        productId: product.id,
        skuCode: product.skuCode,
        description: product.description,
        minStockLevel: product.minStockLevel,
        maxStockLevel: product.maxStockLevel,
        totalQuantity: totalQuantity.toNumber(),
        totalValue: totalValue.toNumber(),
      };
    });

    return valuationReport;
  
  }

  // ---Crear Producto Individual ---
  async createProduct(dto: CreateProductDto) {
    // Validar si ya existe el SKU
    const existing = await this.prisma.product.findUnique({
      where: { companyId_skuCode: { companyId: dto.companyId, skuCode: dto.skuCode } }
    });
    if (existing) throw new BadRequestException('El código SKU ya existe en esta empresa');

    return this.prisma.product.create({
      data: {
        companyId: dto.companyId,
        skuCode: dto.skuCode,
        description: dto.description,
        minStockLevel: dto.minStockLevel || 0,
        maxStockLevel: dto.maxStockLevel || null,
      }
    });
  }

  // --- Actualizar Producto ---
  async updateProduct(id: string, dto: UpdateProductDto) {
    return this.prisma.product.update({
      where: { id },
      data: {
        description: dto.description,
        minStockLevel: dto.minStockLevel,
        maxStockLevel: dto.maxStockLevel,
      }
    });
  }

  // --- Importación Masiva (CSV) ---
  async importProductsFromCsv(filePath: string, companyId: string) {
    const results: any[] = [];
    return new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          let count = 0;
          let errors = 0;
          for (const row of results) {
            try {
              if (!row.sku || !row.description) continue;
              await this.prisma.product.upsert({
                where: { companyId_skuCode: { companyId, skuCode: row.sku } },
                update: {
                  description: row.description,
                  minStockLevel: row.min ? parseInt(row.min) : 5,
                  maxStockLevel: row.max ? parseInt(row.max) : 100,
                },
                create: {
                  companyId,
                  skuCode: row.sku,
                  description: row.description,
                  minStockLevel: row.min ? parseInt(row.min) : 5,
                  maxStockLevel: row.max ? parseInt(row.max) : 100,
                }
              });
              count++;
            } catch (e) { errors++; }
          }
          fs.unlinkSync(filePath); // Limpiar archivo
          resolve({ imported: count, errors });
        })
        .on('error', (err) => reject(err));
    });
  }
}

