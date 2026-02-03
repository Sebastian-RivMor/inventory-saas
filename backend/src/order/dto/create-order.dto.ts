import { IsString, IsEnum, IsArray, ValidateNested, IsNumber, Min, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export enum OrderType {
  PURCHASE = 'PURCHASE', // Compra
  SALE = 'SALE',         // Venta
}

// Sub-clase para validar cada item de la lista (ej: 10 Laptops, 5 Mouses)
class OrderItemDto {
  @IsString()
  productId: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  price: number; // Precio unitario pactado
}

export class CreateOrderDto {
  @IsString()
  companyId: string;

  @IsString()
  userId: string; // El usuario que crea la orden

  @IsString()
  businessPartnerId: string; // El ID del Proveedor (el que acabas de generar)

  @IsEnum(OrderType)
  type: OrderType;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[]; // Lista de productos
  
  @IsOptional()
  expectedDate?: string;
}