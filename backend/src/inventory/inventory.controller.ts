import { Controller, Get, Post, Body, Query, Res, Header } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { RegisterEntryDto } from './dto/register-entry.dto';
import { CreateExitDto } from './dto/create-exit.dto';
import type { Response } from 'express'; // Changed to import type

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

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

  // --- Reporte: Historial de Movimientos ---
  @Get('movements')
  getMovementHistory(
    @Query('companyId') companyId: string,
    @Query('productId') productId?: string,
    @Query('batchId') batchId?: string,
  ) {
    return this.inventoryService.getMovementHistory(companyId, productId, batchId);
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
}