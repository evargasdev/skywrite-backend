import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../core/decorators/current-user.decorator.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { UserRole } from '../users/enum/user.enum.js';
import { AddLeaderboardPointsDto } from './dto/add-leaderboard-points.dto.js';
import { CreateLeaderboardDto } from './dto/create-leaderboard.dto.js';
import { LeaderboardPositionQueryDto } from './dto/leaderboard-position-query.dto.js';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';
import { UpdateLeaderboardDto } from './dto/update-leaderboard.dto.js';
import { LeaderboardsService } from './leaderboards.service.js';

@ApiBearerAuth('bearer')
@Controller('leaderboards')
export class LeaderboardsController {
  constructor(
    private readonly leaderboardsService: LeaderboardsService,
    private readonly profilesService: ProfilesService,
  ) {}

  @Get()
  findAll(@Query() query: LeaderboardQueryDto) {
    return this.leaderboardsService.findAll(query);
  }

  @Get('seasons')
  findSeasons(@Query() query: LeaderboardPositionQueryDto) {
    return this.leaderboardsService.findSeasons(query.gameId);
  }

  @Get('game/:gameId/season/:season')
  findByGameAndSeason(
    @UuidParam('gameId') gameId: string,
    @Query() pagination: PaginationDto,
    @Param('season') season: string,
  ) {
    return this.leaderboardsService.findByGameAndSeason(
      gameId,
      season,
      pagination,
    );
  }

  @Get('game/:gameId')
  findByGame(
    @UuidParam('gameId') gameId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.leaderboardsService.findByGame(gameId, pagination);
  }

  @Get('me')
  async findMyPosition(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LeaderboardPositionQueryDto,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.leaderboardsService.findMyPosition(
      profile.id,
      query.gameId,
      query.season,
    );
  }

  @Post()
  @Roles(UserRole.STAFF)
  create(@Body() dto: CreateLeaderboardDto) {
    return this.leaderboardsService.upsertEntry(dto);
  }

  @Post('points/add')
  @Roles(UserRole.STAFF)
  addPoints(@Body() dto: AddLeaderboardPointsDto) {
    return this.leaderboardsService.addPoints(
      dto.gameId,
      dto.profileId,
      dto.season,
      dto.points,
      dto.matchesPlayed,
    );
  }

  @Patch(':id')
  @Roles(UserRole.STAFF)
  update(@UuidParam('id') id: string, @Body() dto: UpdateLeaderboardDto) {
    return this.leaderboardsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.STAFF)
  remove(@UuidParam('id') id: string) {
    return this.leaderboardsService.removeEntry(id);
  }
}
