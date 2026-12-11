import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import {
  throwConflict,
  throwError,
  throwNotFound,
} from '../../common/throw-error.js';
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
    if (await this.findBySlug(dto.slug)) {
      return throwConflict('Game slug already exists');
    }
    try {
      return await this.gamesRepository.save(this.gamesRepository.create(dto));
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        return throwConflict('Game slug already exists');
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to create game',
        error,
      );
    }
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginationResponseDto<Game>> {
    const { offset, limit, search } = paginationDto;

    const query = this.gamesRepository
      .createQueryBuilder('games')
      .where('games.deletedAt IS NULL');

    if (search) {
      query.andWhere('LOWER(games.name) LIKE LOWER(:search)', {
        search: `%${search}%`,
      });
    }

    const [data, total] = await query
      .orderBy('games.name', 'ASC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { data, total, offset, limit };
  }

  async findOne(id: string): Promise<Game> {
    const game = await this.gamesRepository.findOne({ where: { id } });
    if (!game) return throwNotFound('Game not found');
    return game;
  }

  async findBySlug(slug: string): Promise<Game | null> {
    return this.gamesRepository.findOne({ where: { slug } });
  }

  async update(id: string, dto: UpdateGameDto): Promise<Game> {
    const game = await this.findOne(id);
    if (
      dto.slug &&
      dto.slug !== game.slug &&
      (await this.findBySlug(dto.slug))
    ) {
      return throwConflict('Game slug already exists');
    }
    Object.assign(game, dto);
    try {
      return await this.gamesRepository.save(game);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        return throwConflict('Game slug already exists');
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to update game',
        error,
      );
    }
  }

  async setActive(id: string, isActive: boolean): Promise<Game> {
    const game = await this.findOne(id);
    game.isActive = isActive;
    return this.gamesRepository.save(game);
  }

  async softDelete(id: string): Promise<void> {
    const game = await this.findOne(id);
    await this.gamesRepository.softDelete(game.id);
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }
}
