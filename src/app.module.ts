import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';
import { LoyaltyModule } from './modules/loyalty/loyalty.module.js';
import { LeaderboardsModule } from './modules/leaderboards/leaderboards.module.js';
import { PreordersModule } from './modules/preorders/preorders.module.js';
import { TicketsModule } from './modules/tickets/tickets.module.js';
import { SessionsModule } from './modules/sessions/sessions.module.js';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    ProfilesModule,
    LoyaltyModule,
    LeaderboardsModule,
    PreordersModule,
    TicketsModule,
    SessionsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
