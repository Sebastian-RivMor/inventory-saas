import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: 'TU_SECRETO_SUPER_SEGURO', // En prod usa variables de entorno (.env)
    });
  }

  async validate(payload: any) {
    // Esto inyecta los datos en "req.user" en los controladores
    return { userId: payload.sub, email: payload.email, role: payload.role, companyId: payload.companyId };
  }
}