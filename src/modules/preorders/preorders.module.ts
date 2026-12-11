import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PreordersService } from './preorders.service.js';
import { PreordersController } from './preorders.controller.js';
import { Preorder } from './entities/preorder.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { Game } from '../games/entities/game.entity.js';
import { ProfilesModule } from '../profiles/profiles.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Preorder, Profile, Game]),
    ProfilesModule,
  ],
  controllers: [PreordersController],
  providers: [PreordersService],
  exports: [PreordersService],
})
export class PreordersModule {}
