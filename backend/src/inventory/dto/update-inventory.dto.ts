// src/inventory/dto/update-inventory.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateEntryDto } from './create-inventory.dto'; // <--- OJO AQUÍ

export class UpdateInventoryDto extends PartialType(CreateEntryDto) {}