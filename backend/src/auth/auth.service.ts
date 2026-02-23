import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService
  ) { }

  async login(email: string, pass: string) {
    const user = await this.usersService.findOneByEmail(email);

    // Validar usuario y contraseña (usando bcrypt)
    if (!user || !(await bcrypt.compare(pass, user.password))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Crear el Token ("DNI Digital") con los datos clave
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId
      }
    };
  }
}