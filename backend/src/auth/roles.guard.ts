import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Obtener los roles requeridos del decorador @Roles
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    
    // Si no hay roles definidos, el endpoint es público para cualquier logueado
    if (!requiredRoles) return true;

    // 2. Obtener el usuario de la petición (inyectado por el JwtAuthGuard)
    const { user } = context.switchToHttp().getRequest();
    
    // 3. Verificar si el rol del usuario está en la lista permitida
    return requiredRoles.includes(user.role);
  }
}