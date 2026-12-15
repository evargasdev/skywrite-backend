import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Patch,
  Post,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../../core/decorators/current-user.decorator.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { UserRole } from '../users/enum/user.enum.js';
import { CreatePreorderDto } from './dto/create-preorder.dto.js';
import { RegisterPaymentDto } from './dto/register-payment.dto.js';
import { UpdatePreorderDto } from './dto/update-preorder.dto.js';
import { PreordersService } from './preorders.service.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { PreorderQueryDto } from './dto/preorder-query.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth('bearer')
@Controller('preorders')
export class PreordersController {
  constructor(
    private readonly preordersService: PreordersService,
    private readonly profilesService: ProfilesService,
  ) {}

  @Post()
  async create(
    @Body() dto: CreatePreorderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (user.role === UserRole.STAFF) {
      if (!dto.profileId) {
        throw new BadRequestException('A player profile is required');
      }
      return this.preordersService.create(dto, dto.profileId);
    }
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.preordersService.create(dto, profile.id);
  }

  @Get()
  @Roles(UserRole.STAFF)
  findAll(@Query() pagination: PreorderQueryDto) {
    return this.preordersService.findAll(pagination);
  }

  @Get('me')
  async findMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PreorderQueryDto,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.preordersService.findByProfile(profile.id, pagination);
  }

  @Get(':id')
  async findOne(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const preorder = await this.preordersService.findOne(id);
    await this.assertOwnerOrStaff(preorder.profileId, user);
    return preorder;
  }

  @Patch(':id')
  async update(
    @UuidParam('id') id: string,
    @Body() dto: UpdatePreorderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const preorder = await this.preordersService.findOne(id);
    await this.assertOwnerOrStaff(preorder.profileId, user);
    return this.preordersService.update(id, dto);
  }

  @Post(':id/payment')
  @Roles(UserRole.STAFF)
  registerPayment(
    @UuidParam('id') id: string,
    @Body() dto: RegisterPaymentDto,
  ) {
    return this.preordersService.registerPayment(id, dto);
  }

  @Post(':id/cancel')
  async cancel(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const preorder = await this.preordersService.findOne(id);
    await this.assertOwnerOrStaff(preorder.profileId, user);
    return this.preordersService.cancel(id);
  }

  @Post(':id/deliver')
  @Roles(UserRole.STAFF)
  deliver(@UuidParam('id') id: string) {
    return this.preordersService.deliver(id);
  }

  @Delete(':id')
  async remove(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const preorder = await this.preordersService.findOne(id);
    await this.assertOwnerOrStaff(preorder.profileId, user);
    return this.preordersService.softDelete(id);
  }

  private async assertOwnerOrStaff(
    profileId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    if (user.role === UserRole.STAFF) return;
    const profile = await this.profilesService.findOne(profileId);
    if (
      profile.userId !== user.userId
    ) {
      throw new ForbiddenException('You cannot access this preorder');
    }
  }
}
