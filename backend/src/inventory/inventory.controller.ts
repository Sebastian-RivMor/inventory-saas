import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { RegisterEntryDto } from './dto/register-entry.dto';
import { CreateExitDto } from './dto/create-exit.dto';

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
}