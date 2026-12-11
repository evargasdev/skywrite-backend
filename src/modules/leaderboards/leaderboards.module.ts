import { Module } from '@nestjs/common';
import { LeaderboardsService } from './leaderboards.service.js';
import { LeaderboardsController } from './leaderboards.controller.js';

@Module({
  controllers: [LeaderboardsController],
  providers: [LeaderboardsService],
})
export class LeaderboardsModule {}
