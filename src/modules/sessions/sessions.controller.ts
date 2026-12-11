import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { PaginationSessionsDto } from './dto/index.js';
import { SessionsService } from './sessions.service.js';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get(':userId')
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async findByUser(
    @Param('userId') userId: string,
    @Query() paginationSessionsDto: PaginationSessionsDto,
  ) {
    return this.sessionsService.findActiveByUserId({
      ...paginationSessionsDto,
      userId,
    });
  }

  @Get('revoked/:id')
  async isRevoked(@Param('id') id: string) {
    return this.sessionsService.isRevoked(id);
  }
}
