import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConfigModule } from '@nestjs/config';
import { authConfig } from './common/config/auth.js';
import { databaseConfig } from './common/config/database.js';
import { DatasourceModule } from './common/database/database.module.js';
import { GeneralModulesModule } from './modules/general-modules.module.js';
import { GamesModule } from './modules/games/games.module.js';
import { validationSchema } from './common/config/schema-validation.js';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { QueryCacheModule } from './common/cache/query-cache.module.js';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    ConfigModule.forRoot({
      load: [databaseConfig, authConfig],
      validationSchema,
    }),
    QueryCacheModule,
    AuthModule,
    GeneralModulesModule,
    DatasourceModule,
    GamesModule,
  ],
  controllers: [],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
