import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { authConfig, type AuthVariables } from '../../../common/config/auth.js';

export interface TokenPayload {
  userId: string;
  role: string;
}

export interface GeneratedTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(authConfig.KEY)
    private readonly authCofig: AuthVariables,
  ) {}

  generateTokens(payload: TokenPayload): GeneratedTokens {
    const jwtPayload = {
      sub: payload.userId,
      role: payload.role,
    };

    const accessToken = this.jwtService.sign(jwtPayload, {
      secret: this.authCofig.secret,
      expiresIn: this.authCofig.accessTtl,
    });
    const refreshToken = randomUUID();

    return { accessToken, refreshToken };
  }

  verifyToken(token: string): TokenPayload {
    const payload = this.jwtService.verify<{ sub: string; role: string }>(token, {
      secret: this.authCofig.secret,
    });

    return { userId: payload.sub, role: payload.role };
  }
}
