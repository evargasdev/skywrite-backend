import { Global, Module } from '@nestjs/common';
import { QueryCacheService } from './query-cache.service.js';

@Global()
@Module({
  providers: [QueryCacheService],
  exports: [QueryCacheService],
})
export class QueryCacheModule {}
