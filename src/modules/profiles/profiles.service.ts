import {
  ForbiddenException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { throwError, throwNotFound } from '../../common/throw-error.js';
import { UserRole } from '../users/enum/user.enum.js';
import { User } from '../users/entities/user.entity.js';
import { CreateProfileDto } from './dto/create-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { Profile } from './entities/profile.entity.js';
import { QueryCacheService } from '../../common/cache/query-cache.service.js';

export interface PlayerProfileSummary {
  id: string;
  name: string;
  phoneNumber: string;
  qrToken: string;
  currentStamps: number;
  completedCards: number;
  user: { id: string; email: string };
}

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly queryCache: QueryCacheService,
  ) {}

  async create(dto: CreateProfileDto): Promise<Profile> {
    const user = await this.usersRepository.findOne({
      where: { id: dto.userId },
    });
    if (!user) return throwNotFound('User not found');
    if (user.role !== UserRole.PLAYER) {
      throw new ForbiddenException('Only player users can have a profile');
    }
    try {
      const profile = await this.profilesRepository.save(
        this.profilesRepository.create({
          userId: dto.userId,
          name: dto.name,
          phoneNumber: dto.phoneNumber,
        }),
      );
      this.queryCache.invalidate('profiles:list');
      this.queryCache.invalidate(`profiles:by-user:${dto.userId}`);
      this.queryCache.invalidate('leaderboards:list');
      this.queryCache.invalidate('tickets:list');
      this.queryCache.invalidate('preorders:list');
      return profile;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        return throwError(
          HttpStatus.CONFLICT,
          'Profile already exists for user',
        );
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to create profile',
        error,
      );
    }
  }

  async findByUserId(userId: string): Promise<Profile> {
    return this.queryCache.getOrLoad(`profiles:by-user:${userId}`, async () => {
      const user = await this.usersRepository.findOne({ where: { id: userId } });
      if (!user || user.role !== UserRole.PLAYER) {
        return throwNotFound('Profile not found');
      }
      const profile = await this.profilesRepository.findOne({
        where: { userId },
      });
      if (!profile) return throwNotFound('Profile not found');
      return profile;
    });
  }

  async findByQrToken(qrToken: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({
      where: { qrToken },
    });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  async findPlayerByQrToken(qrToken: string): Promise<PlayerProfileSummary> {
    const profile = await this.profilesRepository
      .createQueryBuilder('profile')
      .leftJoinAndSelect('profile.user', 'user')
      .select([
        'profile.id',
        'profile.name',
        'profile.phoneNumber',
        'profile.qrToken',
        'profile.currentStamps',
        'profile.completedCards',
        'user.id',
        'user.email',
      ])
      .where('profile.qrToken = :qrToken', { qrToken })
      .andWhere('user.role = :role', { role: UserRole.PLAYER })
      .getOne();
    if (!profile) return throwNotFound('Profile not found');
    return this.toPlayerSummary(profile);
  }

  async findPlayers(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<PlayerProfileSummary>> {
    const { offset, limit, search } = pagination;
    const key = `profiles:list:${JSON.stringify({ offset, limit, search })}`;
    return this.queryCache.getOrLoad(key, async () => {
      const query = this.profilesRepository
        .createQueryBuilder('profile')
        .leftJoinAndSelect('profile.user', 'user')
        .select([
          'profile.id',
          'profile.name',
          'profile.phoneNumber',
          'profile.qrToken',
          'profile.currentStamps',
          'profile.completedCards',
          'user.id',
          'user.email',
        ])
        .where('profile.deletedAt IS NULL')
        .andWhere('user.role = :role', { role: UserRole.PLAYER });
      if (search) {
        query.andWhere(
          '(LOWER(profile.name) LIKE LOWER(:search) OR LOWER(user.email) LIKE LOWER(:search) OR LOWER(profile.phoneNumber) LIKE LOWER(:search))',
          { search: `%${search}%` },
        );
      }
      const [profiles, total] = await query
        .orderBy('profile.name', 'ASC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();
      return {
        data: profiles.map((profile) => this.toPlayerSummary(profile)),
        total,
        offset,
        limit,
      };
    });
  }

  async findOne(id: string): Promise<Profile> {
    const profile = await this.profilesRepository
      .createQueryBuilder('profile')
      .innerJoin('profile.user', 'user')
      .where('profile.id = :id', { id })
      .andWhere('user.role = :role', { role: UserRole.PLAYER })
      .getOne();
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  async update(id: string, dto: UpdateProfileDto): Promise<Profile> {
    const profile = await this.findOne(id);
    if (dto.name !== undefined) profile.name = dto.name;
    if (dto.phoneNumber !== undefined) profile.phoneNumber = dto.phoneNumber;
    const updated = await this.profilesRepository.save(profile);
    this.queryCache.invalidate('profiles:list');
    this.queryCache.invalidate(`profiles:by-user:${profile.userId}`);
    this.queryCache.invalidate('leaderboards:list');
    this.queryCache.invalidate('tickets:list');
    this.queryCache.invalidate('preorders:list');
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    const profile = await this.findOne(id);
    await this.profilesRepository.softDelete(profile.id);
    this.queryCache.invalidate(`profiles:by-user:${profile.userId}`);
    this.queryCache.invalidate('profiles:list');
    this.queryCache.invalidate('leaderboards:list');
    this.queryCache.invalidate('tickets:list');
    this.queryCache.invalidate('preorders:list');
    this.queryCache.invalidate('loyalty:profile-badges');
    this.queryCache.invalidate('loyalty:stamp-history');
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }

  private toPlayerSummary(profile: Profile): PlayerProfileSummary {
    return {
      id: profile.id,
      name: profile.name,
      phoneNumber: profile.phoneNumber,
      qrToken: profile.qrToken,
      currentStamps: profile.currentStamps,
      completedCards: profile.completedCards,
      user: {
        id: profile.user.id,
        email: profile.user.email,
      },
    };
  }
}
