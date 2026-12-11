import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { CreateGameDto } from './dto/create-game.dto.js';
import { UpdateGameDto } from './dto/update-game.dto.js';
import { Game } from './entities/game.entity.js';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(Game)
    private readonly gamesRepository: Repository<Game>,
  ) {}

  async create(dto: CreateGameDto): Promise<Game> {
    const game = this.gamesRepository.create(dto);
    return this.gamesRepository.save(game);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginationResponseDto<Game>> {
    const { offset = 0, limit = 10, search } = paginationDto;

    const query = this.gamesRepository
      .createQueryBuilder('games')
      .where('games.deletedAt IS NULL');

    if (search) {
      query.andWhere('LOWER(games.name) LIKE LOWER(:search)', {
        search: `%${search}%`,
      });
    }

    const [data, total] = await query
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { data, total, offset, limit };
  }
}
