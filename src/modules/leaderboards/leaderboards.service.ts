import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { Game } from '../games/entities/game.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreateLeaderboardDto } from './dto/create-leaderboard.dto.js';
import { UpdateLeaderboardDto } from './dto/update-leaderboard.dto.js';
import { Leaderboard } from './entities/leaderboard.entity.js';

@Injectable()
export class LeaderboardsService {
  constructor(
    @InjectRepository(Leaderboard)
    private readonly leaderboardsRepository: Repository<Leaderboard>,
    @InjectRepository(Game)
    private readonly gamesRepository: Repository<Game>,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
  ) {}

  async findAll(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Leaderboard>> {
    const { offset, limit } = pagination;
    const [data, total] = await this.leaderboardsRepository
      .createQueryBuilder('entry')
      .where('entry.deletedAt IS NULL')
      .orderBy('entry.points', 'DESC')
      .addOrderBy('entry.matchesPlayed', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findByGame(
    gameId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Leaderboard>> {
    const { offset, limit } = pagination;
    const [data, total] = await this.leaderboardsRepository
      .createQueryBuilder('entry')
      .where('entry.gameId = :gameId', { gameId })
      .andWhere('entry.deletedAt IS NULL')
      .orderBy('entry.points', 'DESC')
      .addOrderBy('entry.matchesPlayed', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findByGameAndSeason(
    gameId: string,
    season: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Leaderboard>> {
    const { offset, limit } = pagination;
    const [data, total] = await this.leaderboardsRepository
      .createQueryBuilder('entry')
      .where('entry.gameId = :gameId', { gameId })
      .andWhere('entry.season = :season', { season })
      .andWhere('entry.deletedAt IS NULL')
      .orderBy('entry.points', 'DESC')
      .addOrderBy('entry.matchesPlayed', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findMyPosition(
    profileId: string,
    gameId?: string,
    season?: string,
  ): Promise<Array<Leaderboard & { position: number }>> {
    const parameters: unknown[] = [profileId];
    let conditions = 'profile_id = $1 AND deleted_at IS NULL';
    if (gameId) {
      parameters.push(gameId);
      conditions += ` AND game_id = $${parameters.length}`;
    }
    if (season) {
      parameters.push(season);
      conditions += ` AND season = $${parameters.length}`;
    }
    return this.leaderboardsRepository.query(
      `SELECT id, game_id AS "gameId", profile_id AS "profileId", season, points,
              matches_played AS "matchesPlayed",
              RANK() OVER (
                PARTITION BY game_id, season
                ORDER BY points DESC, matches_played DESC
              )::int AS position
       FROM leaderboards
       WHERE ${conditions}
       ORDER BY game_id, season, points DESC, matches_played DESC`,
      parameters,
    );
  }

  async upsertEntry(dto: CreateLeaderboardDto): Promise<Leaderboard> {
    await this.ensureReferences(dto.gameId, dto.profileId);
    await this.leaderboardsRepository.query(
      `INSERT INTO leaderboards (game_id, profile_id, season, points, matches_played)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (game_id, profile_id, season)
       DO UPDATE SET points = EXCLUDED.points,
                     matches_played = EXCLUDED.matches_played,
                     deleted_at = NULL`,
      [
        dto.gameId,
        dto.profileId,
        dto.season,
        dto.points ?? 0,
        dto.matchesPlayed ?? 0,
      ],
    );
    const entry = await this.leaderboardsRepository.findOne({
      where: {
        gameId: dto.gameId,
        profileId: dto.profileId,
        season: dto.season,
      },
    });
    if (!entry)
      return throwNotFound('Leaderboard entry not found after upsert');
    return entry;
  }

  async addPoints(
    gameId: string,
    profileId: string,
    season: string,
    points: number,
    matchesPlayed = 1,
  ): Promise<Leaderboard> {
    if (
      !Number.isInteger(points) ||
      points < 0 ||
      !Number.isInteger(matchesPlayed) ||
      matchesPlayed < 0
    ) {
      throw new BadRequestException(
        'Points and matches played must be non-negative integers',
      );
    }
    await this.ensureReferences(gameId, profileId);
    await this.leaderboardsRepository.query(
      `INSERT INTO leaderboards (game_id, profile_id, season, points, matches_played)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (game_id, profile_id, season)
       DO UPDATE SET points = leaderboards.points + EXCLUDED.points,
                     matches_played = leaderboards.matches_played + EXCLUDED.matches_played,
                     deleted_at = NULL`,
      [gameId, profileId, season, points, matchesPlayed],
    );
    const entry = await this.leaderboardsRepository.findOne({
      where: { gameId, profileId, season },
    });
    if (!entry)
      return throwNotFound('Leaderboard entry not found after points update');
    return entry;
  }

  async update(id: string, dto: UpdateLeaderboardDto): Promise<Leaderboard> {
    const entry = await this.findEntry(id);
    Object.assign(entry, dto);
    return this.leaderboardsRepository.save(entry);
  }

  async removeEntry(id: string): Promise<void> {
    const entry = await this.findEntry(id);
    await this.leaderboardsRepository.softDelete(entry.id);
  }

  private async findEntry(id: string): Promise<Leaderboard> {
    const entry = await this.leaderboardsRepository.findOne({ where: { id } });
    if (!entry) return throwNotFound('Leaderboard entry not found');
    return entry;
  }

  private async ensureReferences(
    gameId: string,
    profileId: string,
  ): Promise<void> {
    const [game, profile] = await Promise.all([
      this.gamesRepository.findOne({ where: { id: gameId } }),
      this.profilesRepository.findOne({ where: { id: profileId } }),
    ]);
    if (!game) throwNotFound('Game not found');
    if (!profile) throwNotFound('Profile not found');
  }
}
