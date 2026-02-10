import { Controller, Get, Body, Param, Patch, UseGuards, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard'; 
import { Role } from '@prisma/client';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Listar mi equipo
  @UseGuards(JwtAuthGuard)
  @Get()
  getMyTeam(@Request() req) {
    // El companyId viene del Token del usuario logueado (req.user)
    return this.usersService.findByCompany(req.user.companyId);
  }

  // Cambiar rol de un empleado
  @UseGuards(JwtAuthGuard)
  @Patch(':id/role')
  updateRole(@Param('id') id: string, @Body('role') role: Role, @Request() req) {
    // Aquí podrías validar que req.user.role === 'ADMIN_EMPRESA'
    return this.usersService.updateRole(id, role, req.user.companyId);
  }
}