import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // Buscar usuario por email (para el Login)
  async findOneByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  // Listar usuarios de una empresa (Para la pantalla "Equipo")
  async findByCompany(companyId: string) {
    return this.prisma.user.findMany({
      where: { companyId },
      select: { id: true, name: true, email: true, role: true, createdAt: true } // No devolvemos el password
    });
  }

  // Cambiar rol (Solo Admin podrá usar esto)
  async updateRole(id: string, role: Role, companyId: string) {
    // Verificamos que el usuario pertenezca a la empresa del solicitante
    const user = await this.prisma.user.findFirst({ where: { id, companyId } });
    if (!user) throw new NotFoundException('Usuario no encontrado en tu empresa');

    return this.prisma.user.update({
      where: { id },
      data: { role }
    });
  }
}