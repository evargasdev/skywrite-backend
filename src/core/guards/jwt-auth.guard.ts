import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { authConfig, type AuthVariables } from '../../common/config/auth.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { SessionsService } from '../../modules/sessions/sessions.service.js';

interface RequestWithUser {
  headers: { authorization?: string };
  user?: { userId: string; role: string };
}

interface AccessTokenPayload {
  sub: string;
  role: string;
  sid: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    @Inject(authConfig.KEY)
    private readonly authConfig: AuthVariables,
    private readonly sessionsService: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const token = authorization.slice('Bearer '.length);

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.authConfig.secret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.sid !== 'string' ||
      !(await this.sessionsService.isActive(payload.sid, payload.sub))
    ) {
      throw new UnauthorizedException('Invalid or revoked access token');
    }

    request.user = { userId: payload.sub, role: payload.role };
    return true;
  }
}
