import { Module } from '@nestjs/common';
import { GamesModule } from './games/games.module.js';
import { LeaderboardsModule } from './leaderboards/leaderboards.module.js';
import { LoyaltyModule } from './loyalty/loyalty.module.js';
import { PreordersModule } from './preorders/preorders.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { TicketsModule } from './tickets/tickets.module.js';
import { UsersModule } from './users/users.module.js';
import { CreditModule } from './credit/credit.module.js';

@Module({
  imports: [
    UsersModule,
    ProfilesModule,
    GamesModule,
    LoyaltyModule,
    LeaderboardsModule,
    PreordersModule,
    TicketsModule,
    SessionsModule,
    CreditModule,
  ],
})
export class GeneralModulesModule {}
