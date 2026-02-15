
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ValuationMethod } from '@prisma/client';

export class UpdateCompanyDto {
    @IsEnum(ValuationMethod)
    @IsOptional()
    valuationMethod?: ValuationMethod;

    @IsString()
    @IsOptional()
    name?: string;
}
