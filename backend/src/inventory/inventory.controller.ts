import { Controller, Get, Post, Body, Query, Res, Header, BadRequestException, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { RegisterEntryDto } from './dto/register-entry.dto';
import { CreateExitDto } from './dto/create-exit.dto';
import type { Response } from 'express'; // Changed to import type
import { UseInterceptors, UploadedFile, Param, Patch } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) { }

  // --- MIGO: Entrada de Mercancía (Nivel SAP) ---
  @Post('entry')
  registerEntry(@Body() registerEntryDto: RegisterEntryDto) {
    return this.inventoryService.registerEntry(registerEntryDto);
  }

  // --- Salida de Mercancía ---
  @Post('exit')
  registerExit(@Body() createExitDto: CreateExitDto) {
    return this.inventoryService.registerExit(createExitDto);
  }

  // --- Reporte: Listar Inventario ---
  @Get()
  @Roles('ADMIN_EMPRESA', 'JEFE_ALMACEN', 'OPERADOR', 'AUDITOR')
  findAll(@Query('companyId') companyId: string) {
    return this.inventoryService.findAllProducts(companyId);
  }

  // --- Reporte: Exportar Inventario a CSV ---
  @Get('export-csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="inventario.csv"')
  async exportCsv(@Query('companyId') companyId: string, @Res() res: Response): Promise<void> {
    const csvString = await this.inventoryService.exportInventoryToCsv(companyId);
    res.send(csvString);
  }

  // --- Reporte: Exportar Inventario a Excel ---
  @Get('export-excel')
  @Header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Header('Content-Disposition', 'attachment; filename="inventario.xlsx"')
  async exportExcel(@Query('companyId') companyId: string, @Res() res: Response): Promise<void> {
    const buffer = await this.inventoryService.exportInventoryToExcel(companyId);
    res.send(buffer);
  }

  // --- Reporte: Historial de Movimientos ---
  @Get('movements')
  getMovementHistory(
    @Query('companyId') companyId: string,
    @Query('productId') productId?: string,
    @Query('batchId') batchId?: string,
  ) {
    return this.inventoryService.getMovementHistory(companyId, productId, batchId);
  }

  // --- Reporte: Exportar Historial de Movimientos a Excel ---
  @Get('movements/export-excel')
  @Header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Header('Content-Disposition', 'attachment; filename="movimientos.xlsx"')
  async exportMovementsExcel(@Query('companyId') companyId: string, @Res() res: Response): Promise<void> {
    const buffer = await this.inventoryService.exportMovementsToExcel(companyId);
    res.send(buffer);
  }

  // --- Reporte: Valoración de Inventario ---
  @Get('valuation-report')
  getInventoryValuation(
    @Query('companyId') companyId: string,
    @Query('productId') productId?: string,
    @Query('location') location?: string,
  ) {
    return this.inventoryService.getInventoryValuation(companyId, productId, location);
  }

  @Post('product')
  @Roles('ADMIN_EMPRESA', 'JEFE_ALMACEN')
  createProduct(@Body() dto: CreateProductDto) {
    return this.inventoryService.createProduct(dto);
  }

  @Patch('product/:id')
  @Roles('ADMIN_EMPRESA', 'JEFE_ALMACEN')
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.inventoryService.updateProduct(id, dto);
  }

  @Post('import-csv')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const randomName = Array(32).fill(null).map(() => (Math.round(Math.random() * 16)).toString(16)).join('');
        cb(null, `${randomName}${extname(file.originalname)}`);
      }
    })
  }))
  async importCsv(@UploadedFile() file: Express.Multer.File, @Body('companyId') companyId: string) {
    if (!file) throw new BadRequestException('Archivo no encontrado');
    return this.inventoryService.importProductsFromCsv(file.path, companyId);
  }

  @Patch('batch/:id/location')
  @Roles('ADMIN_EMPRESA', 'JEFE_ALMACEN', 'OPERADOR')
  updateBatchLocation(@Param('id') id: string, @Body('location') location: string) {
    return this.inventoryService.updateBatchLocation(id, location);
  }
}