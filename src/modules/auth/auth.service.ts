import { HttpStatus, Injectable } from '@nestjs/common';
import { hashToken } from '../../common/helpers.js';
import { throwError, throwUnauthorized } from '../../common/throw-error.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { UserRole } from '../users/enum/user.enum.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { LogoutAllDto } from './dto/logout-all.dto.js';
import { LogoutByRefreshTokenDto } from './dto/logout-by-refresh-token.dto.js';
import { LogoutBySessionIdDto } from './dto/logout-by-session-id.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './services/password.service.js';
import { TokenService } from './services/token.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly profilesService: ProfilesService,
    private readonly sessionsService: SessionsService,
    private readonly tokenService: TokenService,
    private readonly passwordService: PasswordService,
  ) {}

  async register(dto: RegisterDto) {
    let user = await this.usersService.findByEmail(dto.email);

    if (user) {
      return throwUnauthorized('Invalid credentials');
    }

    user = await this.usersService.create({
      email: dto.email,
      password: dto.password,
      role: UserRole.PLAYER,
    });

    await this.profilesService.create({
      userId: user.id,
      name: dto.name,
    });

    const { passwordHash: _passwordHash, ...safeUser } = user;

    const { tokens } = await this.createSessionTokens(user.id, user.role);

    return { user: safeUser, ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);

    if (!user) {
      return throwUnauthorized('Invalid credentials');
    }

    const { passwordHash, ...safeUser } = user;

    const isPasswordValid = await this.passwordService.comparePassword(
      dto.password,
      passwordHash!,
    );

    if (!isPasswordValid) {
      return throwUnauthorized('Invalid credentials');
    }

    const { tokens } = await this.createSessionTokens(user.id, user.role);

    return { user: safeUser, ...tokens };
  }

  async refresh(dto: RefreshTokenDto) {
    const tokenHash = hashToken(dto.refreshToken);
    const session = await this.sessionsService.findByTokenHash(tokenHash);

    if (!session) {
      return throwUnauthorized('Invalid refresh token');
    }

    if (session.revokedAt) {
      await this.sessionsService.revokeByUserId(session.userId);
      return throwUnauthorized('Refresh token reuse detected; all sessions revoked');
    }

    if (!this.sessionsService.isValid(session)) {
      return throwUnauthorized('Refresh token expired');
    }

    const user = await this.usersService.findById(session.userId);
    if (!user) {
      return throwUnauthorized('User not found');
    }

    await this.sessionsService.revoke(session.id);

    const { tokens, sessionId } = await this.createSessionTokens(user.id, user.role);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      sessionActive: sessionId,
    };
  }

  async logoutByRefreshToken(dto: LogoutByRefreshTokenDto) {
    const tokenHash = hashToken(dto.refreshToken);
    const session = await this.sessionsService.findByTokenHash(tokenHash);

    if (session) {
      await this.sessionsService.revoke(session.id);
    }

    return { success: true };
  }

  async logoutBySessionId(dto: LogoutBySessionIdDto) {
    const session = await this.sessionsService.findById(dto.sessionId);

    if (session) {
      await this.sessionsService.revoke(session.id);
    }

    return { success: true };
  }

  async logoutAll(
    logoutAllDto: LogoutAllDto,
    currentUser: { userId: string; role: string },
  ) {
    const targetUserId = logoutAllDto.userId ?? currentUser.userId;

    if (
      targetUserId !== currentUser.userId &&
      currentUser.role !== UserRole.STAFF
    ) {
      throwError(
        HttpStatus.FORBIDDEN,
        'Only staff or the authenticated user can revoke sessions',
      );
    }

    await this.sessionsService.revokeByUserId(targetUserId);
    return { success: true };
  }

  private async createSessionTokens(userId: string, role: UserRole) {
    const tokens = this.tokenService.generateTokens({ userId, role });

    const session = await this.sessionsService.create({
      userId,
      refreshToken: tokens.refreshToken,
    });

    return { tokens, sessionId: session.id };
  }
}
