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
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../core/decorators/current-user.decorator.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { UserRole } from '../users/enum/user.enum.js';
import { CreateProfileDto } from './dto/create-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfilesService } from './profiles.service.js';

@ApiBearerAuth('bearer')
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Post()
  @Roles(UserRole.STAFF)
  create(@Body() createProfileDto: CreateProfileDto) {
    return this.profilesService.create(createProfileDto);
  }

  @Get()
  @Roles(UserRole.STAFF)
  findPlayers(@Query() query: PaginationDto) {
    return this.profilesService.findPlayers(query);
  }

  @Get('me')
  findMe(@CurrentUser() user: AuthenticatedUser) {
    return this.profilesService.findByUserId(user.userId);
  }

  @Get('qr/:qrToken')
  @Roles(UserRole.STAFF)
  findByQrToken(@UuidParam('qrToken') qrToken: string) {
    return this.profilesService.findPlayerByQrToken(qrToken);
  }

  @Get(':id')
  async findOne(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const profile = await this.profilesService.findOne(id);
    if (
      profile.userId !== user.userId &&
      user.role !== UserRole.STAFF &&
      user.role !== UserRole.STAFF
    ) {
      throw new ForbiddenException('You cannot access this profile');
    }
    return profile;
  }

  @Patch('me')
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const profile = await this.profilesService.findByUserId(user.userId);
    return this.profilesService.update(profile.id, updateProfileDto);
  }

  @Roles(UserRole.STAFF)
  @Delete(':id')
  remove(@UuidParam('id') id: string) {
    return this.profilesService.softDelete(id);
  }
}
