import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../../core/decorators/current-user.decorator.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { UserRole } from './enum/user.enum.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ChangeRoleDto } from './dto/change-role.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UsersService } from './users.service.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth('bearer')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(UserRole.STAFF)
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get()
  @Roles(UserRole.STAFF)
  findAll(@Query() pagination: PaginationDto) {
    return this.usersService.findAll(pagination);
  }

  @Get('me')
  async findMe(@CurrentUser() user: AuthenticatedUser) {
    const currentUser = await this.usersService.findById(user.userId);
    if (!currentUser) throw new NotFoundException('User not found');
    return currentUser;
  }

  @Get(':id')
  @Roles(UserRole.STAFF)
  async findOne(@UuidParam('id') id: string) {
    const user = await this.usersService.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  @Patch(':id')
  async update(
    @UuidParam('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (user.userId !== id && user.role !== UserRole.STAFF) {
      throw new ForbiddenException('You can only update your own account');
    }
    return this.usersService.update(id, dto);
  }

  @Patch(':id/role')
  @Roles(UserRole.STAFF)
  changeRole(@UuidParam('id') id: string, @Body() dto: ChangeRoleDto) {
    return this.usersService.changeRole(id, dto.role);
  }

  @Patch(':id/password')
  changePassword(
    @UuidParam('id') id: string,
    @Body() dto: ChangePasswordDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (user.userId !== id) {
      throw new ForbiddenException('You can only change your own password');
    }
    return this.usersService.changePassword(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.STAFF)
  remove(@UuidParam('id') id: string) {
    return this.usersService.softDelete(id);
  }
}
