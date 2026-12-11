import { Body, Controller, Post } from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../../core/decorators/current-user.decorator.js';
import { Public } from '../../core/decorators/public.decorator.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { LogoutAllDto } from './dto/logout-all.dto.js';
import { LogoutByRefreshTokenDto } from './dto/logout-by-refresh-token.dto.js';
import { LogoutBySessionIdDto } from './dto/logout-by-session-id.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Public()
  @Post('logout')
  async logout(@Body() dto: LogoutByRefreshTokenDto) {
    return this.authService.logoutByRefreshToken(dto);
  }

  @Public()
  @Post('logoutBySessionId')
  async logoutBySessionId(@Body() dto: LogoutBySessionIdDto) {
    return this.authService.logoutBySessionId(dto);
  }

  @Post('logoutAll')
  async logoutAll(
    @Body() dto: LogoutAllDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.authService.logoutAll(dto, currentUser);
  }
}
