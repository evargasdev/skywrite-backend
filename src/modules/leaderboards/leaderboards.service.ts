import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { Game } from '../games/entities/game.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreateLeaderboardDto } from './dto/create-leaderboard.dto.js';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';
import { UpdateLeaderboardDto } from './dto/update-leaderboard.dto.js';
import { Leaderboard } from './entities/leaderboard.entity.js';
import { QueryCacheService } from '../../common/cache/query-cache.service.js';

type RankedLeaderboardEntry = Pick<
  Leaderboard,
  | 'id'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
  | 'gameId'
  | 'profileId'
  | 'season'
  | 'points'
  | 'matchesPlayed'
> & {
  profile: Pick<Profile, 'id' | 'name'>;
  position: number;
};

@Injectable()
export class LeaderboardsService {
  constructor(
    @InjectRepository(Leaderboard)
    private readonly leaderboardsRepository: Repository<Leaderboard>,
    @InjectRepository(Game)
    private readonly gamesRepository: Repository<Game>,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    private readonly queryCache: QueryCacheService,
  ) {}

  async findAll(
    query: LeaderboardQueryDto,
  ): Promise<PaginationResponseDto<RankedLeaderboardEntry>> {
    return this.findRankedEntries(query);
  }

  async findSeasons(gameId?: string): Promise<string[]> {
    const key = `leaderboards:seasons:${gameId ?? 'all'}`;
    return this.queryCache.getOrLoad(key, async () => {
      const query = this.leaderboardsRepository
        .createQueryBuilder('entry')
        .select('entry.season', 'season')
        .distinct(true)
        .where('entry.deletedAt IS NULL');
      if (gameId) query.andWhere('entry.gameId = :gameId', { gameId });
      const seasons = await query
        .orderBy('entry.season', 'DESC')
        .getRawMany<{ season: string }>();
      return seasons.map(({ season }) => season);
    });
  }

  async findByGame(
    gameId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<RankedLeaderboardEntry>> {
    return this.findRankedEntries({
      offset: pagination.offset,
      limit: pagination.limit,
      gameId,
    });
  }

  async findByGameAndSeason(
    gameId: string,
    season: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<RankedLeaderboardEntry>> {
    return this.findRankedEntries({
      offset: pagination.offset,
      limit: pagination.limit,
      gameId,
      season,
    });
  }

  private async findRankedEntries(
    query: PaginationDto & { gameId?: string; season?: string },
  ): Promise<PaginationResponseDto<RankedLeaderboardEntry>> {
    const { offset, limit, gameId, season } = query;
    const key = `leaderboards:list:${JSON.stringify({ offset, limit, gameId, season })}`;
    return this.queryCache.getOrLoad(key, async () => {
      const builder = this.leaderboardsRepository
        .createQueryBuilder('entry')
        .innerJoinAndSelect('entry.profile', 'profile')
        .select(['entry', 'profile.id', 'profile.name'])
        .addSelect(
          'RANK() OVER (PARTITION BY entry.gameId, entry.season ORDER BY entry.points DESC, entry.matchesPlayed DESC)',
          'leaderboard_position',
        )
        .where('entry.deletedAt IS NULL');
      if (gameId) builder.andWhere('entry.gameId = :gameId', { gameId });
      if (season) builder.andWhere('entry.season = :season', { season });
      builder
        .orderBy('entry.points', 'DESC')
        .addOrderBy('entry.matchesPlayed', 'DESC')
        .skip(offset)
        .take(limit);

      const [result, total] = await Promise.all([
        builder.getRawAndEntities(),
        builder.clone().getCount(),
      ]);
      const data = result.entities.map((entry, index): RankedLeaderboardEntry => {
        const rawRow: unknown = result.raw[index];
        const position = readLeaderboardPosition(rawRow);
        return {
          id: entry.id,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
          deletedAt: entry.deletedAt,
          gameId: entry.gameId,
          profileId: entry.profileId,
          season: entry.season,
          points: entry.points,
          matchesPlayed: entry.matchesPlayed,
          profile: { id: entry.profile.id, name: entry.profile.name },
          position,
        };
      });
      return { data, total, offset, limit };
    });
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
    const key = `leaderboards:position:${JSON.stringify({ profileId, gameId, season })}`;
    return this.queryCache.getOrLoad(key, () =>
      this.leaderboardsRepository.query(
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
      ),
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
    this.invalidateListCaches();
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
    this.invalidateListCaches();
    return entry;
  }

  async update(id: string, dto: UpdateLeaderboardDto): Promise<Leaderboard> {
    const entry = await this.findEntry(id);
    Object.assign(entry, dto);
    const updated = await this.leaderboardsRepository.save(entry);
    this.invalidateListCaches();
    return updated;
  }

  async removeEntry(id: string): Promise<void> {
    const entry = await this.findEntry(id);
    await this.leaderboardsRepository.softDelete(entry.id);
    this.invalidateListCaches();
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

  private invalidateListCaches(): void {
    this.queryCache.invalidate('leaderboards:list');
    this.queryCache.invalidate('leaderboards:seasons');
    this.queryCache.invalidate('leaderboards:position');
  }
}

function readLeaderboardPosition(raw: unknown): number {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('leaderboard_position' in raw)
  ) {
    throw new Error('Leaderboard query did not return a position');
  }
  const position = Number(raw.leaderboard_position);
  if (!Number.isInteger(position) || position < 1) {
    throw new Error('Leaderboard query returned an invalid position');
  }
  return position;
}
