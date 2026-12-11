import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoyaltyService } from './loyalty.service.js';
import { LoyaltyController } from './loyalty.controller.js';
import { Badge } from './entities/badge.entity.js';
import { ProfileBadge } from './entities/profile-badge.entity.js';
import { StampTransaction } from './entities/stamp_transaction.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { ProfilesModule } from '../profiles/profiles.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Badge, ProfileBadge, StampTransaction, Profile]),
    ProfilesModule,
  ],
  controllers: [LoyaltyController],
  providers: [LoyaltyService],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
