import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

/**
 * Reads { id, role } from the JWT payload.
 * The Express backend signs tokens with: jwt.sign({ id, role }, JWT_SECRET)
 * So we extract those same fields here.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'fallback_secret',
    });
  }

  async validate(payload: { id: string; role: string }) {
    // This object is attached as req.user in every protected route
    return { _id: payload.id, role: payload.role };
  }
}
