import { IsString, IsNotEmpty, IsNumber, Min, IsOptional, IsDateString } from 'class-validator';

export class RegisterEntryDto {
  @IsString()
  @IsNotEmpty()
  companyId: string;

  @IsString()
  @IsNotEmpty()
  productId: string; // OJO: Ahora pedimos ID de producto, no SKU ni Descripción

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsString()
  @IsNotEmpty()
  userId: string;

  // --- Datos del Lote ---
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsNumber()
  @IsOptional()
  unitPrice?: number;

  @IsString()
  @IsOptional()
  location?: string;

  // --- VITAL: El nexo con la Orden de Compra ---
  @IsString()
  @IsOptional()
  orderId?: string; 
}