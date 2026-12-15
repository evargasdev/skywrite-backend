import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../core/decorators/current-user.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { UserRole } from '../users/enum/user.enum.js';
import { PaginationSessionsDto } from './dto/index.js';
import { RevokeSessionsDto } from './dto/revoke-sessions.dto.js';
import { SessionsService } from './sessions.service.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';

@ApiBearerAuth('bearer')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get('me')
  findMe(
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PaginationDto,
  ) {
    return this.sessionsService.findActiveByUserId({
      offset: pagination.offset,
      limit: pagination.limit,
      search: pagination.search,
      userId: user.userId,
    });
  }

  @Get(':id/revoked')
  async isRevoked(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const session = await this.sessionsService.findById(id);
    if (!session) return this.sessionsService.isRevoked(id);
    this.assertOwnerOrStaff(session.userId, user);
    return this.sessionsService.isRevoked(id);
  }

  @Post(':id/revoke')
  async revoke(
    @UuidParam('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const session = await this.sessionsService.findById(id);
    if (!session) return this.sessionsService.revoke(id);
    this.assertOwnerOrStaff(session.userId, user);
    await this.sessionsService.revoke(id);
    return { success: true };
  }

  @Post('revoke-all')
  async revokeAll(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto?: RevokeSessionsDto,
  ) {
    const userId = dto?.userId ?? user.userId;
    this.assertOwnerOrStaff(userId, user);
    await this.sessionsService.revokeByUserId(userId);
    return { success: true };
  }

  private assertOwnerOrStaff(ownerId: string, user: AuthenticatedUser): void {
    if (ownerId !== user.userId && user.role !== UserRole.STAFF) {
      throw new ForbiddenException('You cannot manage this session');
    }
  }
}
