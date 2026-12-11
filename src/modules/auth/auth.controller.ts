import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { LogoutByRefreshTokenDto } from './dto/logout-by-refresh-token.dto.js';
import { LogoutBySessionIdDto } from './dto/logout-by-session-id.dto.js';
import { LogoutAllDto } from './dto/logout-all.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  async logout(@Body() dto: LogoutByRefreshTokenDto) {
    return this.authService.logoutByRefreshToken(dto);
  }

  @Post('logoutBySessionId')
  async logoutBySessionId(@Body() dto: LogoutBySessionIdDto) {
    return this.authService.logoutBySessionId(dto);
  }

  @Post('logoutAll')
  async logoutAll(@Body() dto: LogoutAllDto) {
    return this.authService.logoutAll(dto);
  }
}
