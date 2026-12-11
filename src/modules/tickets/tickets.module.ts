import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TicketsService } from './tickets.service.js';
import { TicketsController } from './tickets.controller.js';
import { Ticket } from './entities/ticket.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { ProfilesModule } from '../profiles/profiles.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Ticket, Profile]), ProfilesModule],
  controllers: [TicketsController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
