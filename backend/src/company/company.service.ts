
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Injectable()
export class CompanyService {
    constructor(private prisma: PrismaService) { }

    async findOne(id: string) {
        const company = await this.prisma.company.findUnique({
            where: { id },
        });
        if (!company) throw new NotFoundException('Empresa no encontrada');
        return company;
    }

    async update(id: string, dto: UpdateCompanyDto) {
        // Check existence
        await this.findOne(id);

        return this.prisma.company.update({
            where: { id },
            data: {
                ...dto,
            },
        });
    }
}
