import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateBusinessPartnerDto } from './dto/create-business-partner.dto';
import { PrismaService } from '../prisma.service';


@Injectable()
export class BusinessPartnerService {
  constructor(private prisma: PrismaService) { }

  async create(createDto: CreateBusinessPartnerDto) {
    // 1. Regla de Negocio: No duplicar RUC en la misma empresa
    const existing = await this.prisma.businessPartner.findFirst({
      where: {
        companyId: createDto.companyId,
        taxId: createDto.taxId,
      },
    });

    if (existing) {
      throw new BadRequestException('Ya existe un socio con este RUC/ID en tu empresa');
    }

    // 2. Guardar en Base de Datos
    return await this.prisma.businessPartner.create({
      data: {
        name: createDto.name,
        taxId: createDto.taxId,
        type: createDto.type,
        email: createDto.email,
        phone: createDto.phone,
        address: createDto.address,
        companyId: createDto.companyId,
      },
    });
  }

  // Listar todos (filtrando por empresa para no mezclar datos)
  async findAll(companyId: string) {
    return await this.prisma.businessPartner.findMany({
      where: { companyId },
      orderBy: { name: 'asc' }, // Ordenar alfabéticamente
    });
  }

  findOne(id: number) { return `This action returns a #${id} businessPartner`; }
  update(id: number, updateDto: any) { return `This action updates a #${id} businessPartner`; }
  remove(id: number) { return `This action removes a #${id} businessPartner`; }
}