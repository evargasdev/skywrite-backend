import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Game } from '../games/entities/game.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { ProfilesModule } from '../profiles/profiles.module.js';
import { Leaderboard } from './entities/leaderboard.entity.js';
import { LeaderboardsController } from './leaderboards.controller.js';
import { LeaderboardsService } from './leaderboards.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Leaderboard, Game, Profile]),
    ProfilesModule,
  ],
  controllers: [LeaderboardsController],
  providers: [LeaderboardsService],
  exports: [LeaderboardsService],
})
export class LeaderboardsModule {}
