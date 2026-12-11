import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../../core/decorators/current-user.decorator.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { UserRole } from '../users/enum/user.enum.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { ChangeTicketStatusDto } from './dto/change-ticket-status.dto.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { ReplyTicketDto } from './dto/reply-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { TicketsService } from './tickets.service.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth('bearer')
@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly ticketsService: TicketsService,
    private readonly profilesService: ProfilesService,
  ) {}

  @Post()
  async create(
    @Body() dto: CreateTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.ticketsService.create(dto, profile.id);
  }

  @Get('me')
  async findMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PaginationDto,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.ticketsService.findByProfile(profile.id, pagination);
  }

  @Get()
  @Roles(UserRole.STAFF)
  findAll(@Query() pagination: PaginationDto) {
    return this.ticketsService.findAll(pagination);
  }

  @Get(':id')
  async findOne(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const ticket = await this.ticketsService.findOne(id);
    await this.assertOwnerOrStaff(ticket.profileId, user);
    return ticket;
  }

  @Patch(':id')
  @Roles(UserRole.STAFF)
  update(
    @UuidParam('id') id: string,
    @Body() dto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRole.STAFF)
  changeStatus(
    @UuidParam('id') id: string,
    @Body() dto: ChangeTicketStatusDto,
  ) {
    return this.ticketsService.changeStatus(id, dto.status);
  }

  @Patch(':id/reply')
  @Roles(UserRole.STAFF)
  reply(@UuidParam('id') id: string, @Body() dto: ReplyTicketDto) {
    return this.ticketsService.reply(id, dto.reply);
  }

  @Delete(':id')
  @Roles(UserRole.STAFF)
  remove(@UuidParam('id') id: string) {
    return this.ticketsService.softDelete(id);
  }

  private async assertOwnerOrStaff(
    profileId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    if (user.role === UserRole.STAFF) return;
    const profile = await this.profilesService.findOne(profileId);
    if (profile.userId !== user.userId) {
      throw new ForbiddenException('You cannot access this ticket');
    }
  }
}
