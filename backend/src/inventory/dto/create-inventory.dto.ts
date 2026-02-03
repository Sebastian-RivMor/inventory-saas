import { IsString, IsNumber, IsOptional, IsDateString, Min } from 'class-validator';

export class CreateEntryDto {
  // Datos de la Empresa (Para el MVP lo enviamos manual, luego vendrá del Token)
  @IsString()
  companyId: string;

  @IsString()
  userId: string;

  // Datos del Producto
  @IsString()
  skuCode: string;

  @IsString()
  description: string;

  // Datos del Lote (Ingreso)
  @IsString()
  batchCode: string;

  @IsDateString()
  expiryDate: string; // "2026-12-31"

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  unitPrice: number;

  @IsString()
  location: string;
}