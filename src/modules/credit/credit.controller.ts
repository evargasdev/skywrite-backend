import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../core/decorators/current-user.decorator.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { UserRole } from '../users/enum/user.enum.js';
import { CreateCreditTransactionDto } from './dto/create-credit-transaction.dto.js';
import { CreditService } from './credit.service.js';

@ApiBearerAuth('bearer')
@Controller('profiles/:profileId/credit')
export class CreditController {
  constructor(private readonly creditService: CreditService) {}

  @Post()
  @Roles(UserRole.STAFF)
  createTransaction(
    @UuidParam('profileId') profileId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCreditTransactionDto,
  ) {
    return this.creditService.createTransaction(profileId, user.userId, dto);
  }

  @Get('history')
  findHistory(
    @UuidParam('profileId') profileId: string,
    @Query() pagination: PaginationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.creditService.findHistory(profileId, pagination, user);
  }
}
