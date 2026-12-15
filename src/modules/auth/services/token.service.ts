import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { authConfig, type AuthVariables } from '../../../common/config/auth.js';

export interface TokenPayload {
  userId: string;
  role: string;
  sessionId: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(authConfig.KEY)
    private readonly authConfig: AuthVariables,
  ) {}

  generateAccessToken(payload: TokenPayload): string {
    const jwtPayload = {
      sub: payload.userId,
      role: payload.role,
      sid: payload.sessionId,
    };

    return this.jwtService.sign(jwtPayload, {
      secret: this.authConfig.secret,
      expiresIn: this.authConfig.accessTtl,
    });
  }

  generateRefreshToken(): string {
    return randomUUID();
  }

  verifyToken(token: string): TokenPayload {
    const payload = this.jwtService.verify<{
      sub: string;
      role: string;
      sid: string;
    }>(token, {
      secret: this.authConfig.secret,
    });

    return { userId: payload.sub, role: payload.role, sessionId: payload.sid };
  }
}
