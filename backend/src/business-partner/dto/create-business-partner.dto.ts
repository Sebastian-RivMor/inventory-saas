import { IsString, IsEmail, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';

// Usamos el Enum para que coincida con lo que definimos en la base de datos
export enum BPType {
  CUSTOMER = 'CUSTOMER',
  SUPPLIER = 'SUPPLIER',
}

export class CreateBusinessPartnerDto {
  @IsString()
  @IsNotEmpty()
  companyId: string;

  @IsString()
  @IsNotEmpty()
  name: string; // Razón Social (Ej: Proveedores del Norte SAC)

  @IsString()
  @IsNotEmpty()
  taxId: string; // RUC o DNI

  @IsEnum(BPType)
  type: BPType; // ¿Es Cliente o Proveedor?

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  address?: string; // Dirección Fiscal

  @IsString()
  @IsOptional()
  phone?: string;
}