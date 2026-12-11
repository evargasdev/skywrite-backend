import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConfigModule } from '@nestjs/config';
import { authConfig } from './common/config/auth.js';
import { databaseConfig } from './common/config/database.js';
import { validationSchema } from './common/database/data-source.js';
import { DatasourceModule } from './common/database/database.module.js';
import { GeneralModulesModule } from './modules/general-modules.module.js';
import { GamesModule } from './modules/games/games.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [ databaseConfig, authConfig],
      validationSchema,
    }),
    AuthModule,
    GeneralModulesModule,
    DatasourceModule,
    GamesModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
