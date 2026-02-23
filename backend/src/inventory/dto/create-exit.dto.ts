import { IsString, IsNumber, Min, IsOptional } from 'class-validator';

export class CreateExitDto {
  @IsString()
  companyId: string;

  @IsString()
  userId: string;

  @IsString()
  skuCode: string;

  @IsNumber()
  @Min(1)
  quantity: number; // ¿Cuántas quiere sacar?

  @IsString()
  @IsOptional()
  client?: string; // ¿A quién se lo vendemos?

  @IsString()
  @IsOptional()
  clientTaxId?: string; // DNI o RUC del cliente
}