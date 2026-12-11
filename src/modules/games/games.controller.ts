import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { Roles } from '../../core/decorators/roles.decorator.js';
import { UuidParam } from '../../core/decorators/uuid-param.decorator.js';
import { UserRole } from '../users/enum/user.enum.js';
import { CreateGameDto } from './dto/create-game.dto.js';
import { SetGameStatusDto } from './dto/set-game-status.dto.js';
import { UpdateGameDto } from './dto/update-game.dto.js';
import { GamesService } from './games.service.js';

@ApiBearerAuth('bearer')
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Post()
  @Roles(UserRole.STAFF)
  create(@Body() createGameDto: CreateGameDto) {
    return this.gamesService.create(createGameDto);
  }

  @Get()
  findAll(@Query() pagination: PaginationDto) {
    return this.gamesService.findAll(pagination);
  }

  @Get(':id')
  findOne(@UuidParam('id') id: string) {
    return this.gamesService.findOne(id);
  }

  @Patch(':id/status')
  @Roles(UserRole.STAFF)
  setActive(@UuidParam('id') id: string, @Body() dto: SetGameStatusDto) {
    return this.gamesService.setActive(id, dto.isActive);
  }

  @Patch(':id')
  @Roles(UserRole.STAFF)
  update(@UuidParam('id') id: string, @Body() dto: UpdateGameDto) {
    return this.gamesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.STAFF)
  remove(@UuidParam('id') id: string) {
    return this.gamesService.softDelete(id);
  }
}
