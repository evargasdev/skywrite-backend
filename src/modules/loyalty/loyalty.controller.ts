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
import { CreateBadgeDto } from './dto/create-badge.dto.js';
import { ScanStampsDto } from './dto/scan-stamps.dto.js';
import { UpdateBadgeDto } from './dto/update-badge.dto.js';
import { LoyaltyService } from './loyalty.service.js';

@ApiBearerAuth('bearer')
@Controller('loyalty')
export class LoyaltyController {
  constructor(
    private readonly loyaltyService: LoyaltyService,
    private readonly profilesService: ProfilesService,
  ) {}

  @Post('stamps/scan')
  @Roles(UserRole.STAFF)
  scanStamps(
    @Body() dto: ScanStampsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.loyaltyService.scanAndAddStamps(dto, user.userId);
  }

  @Get('stamps/me')
  async getMyStampHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PaginationDto,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.loyaltyService.getStampHistory(profile.id, pagination);
  }

  @Get('stamps/profile/:profileId')
  async getProfileStampHistory(
    @UuidParam('profileId') profileId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PaginationDto,
  ) {
    const profile = await this.loyaltyService.findProfile(profileId);
    this.assertOwnerOrStaff(profile.userId, user);
    return this.loyaltyService.getStampHistory(profileId, pagination);
  }

  @Get('stamps/:id')
  async getStampTransaction(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const transaction = await this.loyaltyService.findStampTransaction(id);
    this.assertOwnerOrStaff(transaction.playerId, user);
    return transaction;
  }

  @Get('badges')
  findAllBadges(@Query() pagination: PaginationDto) {
    return this.loyaltyService.findAllBadges(pagination);
  }

  @Get('badges/:id')
  findBadge(@UuidParam('id') id: string) {
    return this.loyaltyService.findBadge(id);
  }

  @Post('badges')
  @Roles(UserRole.STAFF)
  createBadge(@Body() dto: CreateBadgeDto) {
    return this.loyaltyService.createBadge(dto);
  }

  @Patch('badges/:id')
  @Roles(UserRole.STAFF)
  updateBadge(@UuidParam('id') id: string, @Body() dto: UpdateBadgeDto) {
    return this.loyaltyService.updateBadge(id, dto);
  }

  @Delete('badges/:id')
  @Roles(UserRole.STAFF)
  deleteBadge(@UuidParam('id') id: string) {
    return this.loyaltyService.softDeleteBadge(id);
  }

  @Post('badges/:id/award/:profileId')
  @Roles(UserRole.STAFF)
  awardBadge(
    @UuidParam('id') badgeId: string,
    @UuidParam('profileId') profileId: string,
  ) {
    return this.loyaltyService.awardBadge(profileId, badgeId);
  }

  // Register the literal "me" route before the :profileId route below.
  @Get('profiles/me/badges')
  async getMyBadges(
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PaginationDto,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.loyaltyService.findProfileBadges(profile.id, pagination);
  }

  @Get('profiles/:profileId/badges')
  @Roles(UserRole.STAFF)
  getProfileBadges(
    @UuidParam('profileId') profileId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.loyaltyService.findProfileBadges(profileId, pagination);
  }

  @Delete('profiles/:profileId/badges/:badgeId')
  @Roles(UserRole.STAFF)
  removeBadgeFromProfile(
    @UuidParam('profileId') profileId: string,
    @UuidParam('badgeId') badgeId: string,
  ) {
    return this.loyaltyService.removeBadgeFromProfile(profileId, badgeId);
  }

  private assertOwnerOrStaff(ownerId: string, user: AuthenticatedUser): void {
    if (
      ownerId !== user.userId &&
      user.role !== UserRole.STAFF &&
      user.role !== UserRole.STAFF
    ) {
      throw new ForbiddenException('You cannot access this loyalty record');
    }
  }
}
