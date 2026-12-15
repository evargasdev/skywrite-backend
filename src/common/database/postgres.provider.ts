import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { databaseConfig, DatabaseVariables } from '../config/database.js';

export const databaseProvider = TypeOrmModule.forRootAsync({
  imports: [ConfigModule.forFeature(databaseConfig)],
  inject: [databaseConfig.KEY],
  useFactory: (config: DatabaseVariables) => {
    const dirEntities = join(
      import.meta.dirname,
      '/../../**/**/entities/*.entity{.ts,.js}',
    );

    return {
      synchronize: false,
      type: 'postgres',
      ...(config.url
        ? { url: config.url }
        : {
            host: config.host,
            port: config.port,
            username: config.username,
            password: config.password,
            database: config.database,
          }),
      entities: [dirEntities],
    };
  },
});
