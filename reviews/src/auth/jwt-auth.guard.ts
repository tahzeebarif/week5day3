import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Usage: @UseGuards(JwtAuthGuard) on any controller method.
 * Automatically reads the Bearer token, validates it via JwtStrategy,
 * and injects the decoded user as req.user.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
