import { Module } from '@nestjs/common';
import { databaseProvider } from './postgres.provider.js';

@Module({
  imports: [databaseProvider],
  exports: [databaseProvider],
})
export class DatasourceModule {}
