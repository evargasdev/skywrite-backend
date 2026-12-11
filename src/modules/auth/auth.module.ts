import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { authConfig, AuthVariables } from '../../common/config/auth.js';
import { UsersModule } from '../users/users.module.js';
import { JwtModule } from '@nestjs/jwt';
import { PasswordService } from './services/password.service.js';
import { TokenService } from './services/token.service.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { ProfilesModule } from '../profiles/profiles.module.js';

@Module({
  imports: [
    ConfigModule.forFeature(authConfig),
    forwardRef(() => UsersModule), // 👈 Prevents circular module resolution issues
    SessionsModule,
    ProfilesModule, // 👈 Import ProfilesModule instead of providing ProfilesService directly
    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(authConfig)],
      inject: [authConfig.KEY],
      useFactory: (config: AuthVariables) => ({
        secret: config.secret,
        signOptions: { expiresIn: config.accessTtl },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PasswordService, TokenService], // 👈 Removed ProfilesService
  exports: [AuthService, PasswordService], // 👈 Export PasswordService if UsersService injects it
})
export class AuthModule {}