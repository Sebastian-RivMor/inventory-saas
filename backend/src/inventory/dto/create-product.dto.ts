import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateProductDto {
  @IsString()
  companyId: string;

  @IsString()
  skuCode: string;

  @IsString()
  description: string;

  @IsNumber()
  @Min(0)
  minStockLevel: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  maxStockLevel?: number;
}