import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  Repository,
} from 'typeorm';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { throwError, throwNotFound } from '../../common/throw-error.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { Badge } from './entities/badge.entity.js';
import { ProfileBadge } from './entities/profile-badge.entity.js';
import { StampTransaction } from './entities/stamp_transaction.entity.js';
import { CreateBadgeDto } from './dto/create-badge.dto.js';
import { UpdateBadgeDto } from './dto/update-badge.dto.js';
import { ScanStampsDto } from './dto/scan-stamps.dto.js';

@Injectable()
export class LoyaltyService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    @InjectRepository(Badge)
    private readonly badgesRepository: Repository<Badge>,
    @InjectRepository(ProfileBadge)
    private readonly profileBadgesRepository: Repository<ProfileBadge>,
    @InjectRepository(StampTransaction)
    private readonly stampTransactionsRepository: Repository<StampTransaction>,
  ) {}

  async findAllBadges(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Badge>> {
    const { offset, limit, search } = pagination;
    const query = this.badgesRepository.createQueryBuilder('badge');
    if (search) {
      query.andWhere(
        '(LOWER(badge.name) LIKE LOWER(:search) OR LOWER(badge.slug) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }
    const [data, total] = await query
      .orderBy('badge.name', 'ASC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findBadge(id: string): Promise<Badge> {
    const badge = await this.badgesRepository.findOne({ where: { id } });
    if (!badge) return throwNotFound('Badge not found');
    return badge;
  }

  async createBadge(dto: CreateBadgeDto): Promise<Badge> {
    const existing = await this.badgesRepository.findOne({
      where: { slug: dto.slug },
      withDeleted: true,
    });
    if (existing) throw new ConflictException('Badge slug already exists');
    try {
      return await this.badgesRepository.save(this.badgesRepository.create(dto));
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Badge slug already exists');
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to create badge',
        error,
      );
    }
  }

  async updateBadge(id: string, dto: UpdateBadgeDto): Promise<Badge> {
    const badge = await this.findBadge(id);
    if (dto.slug && dto.slug !== badge.slug) {
      const existing = await this.badgesRepository.findOne({
        where: { slug: dto.slug },
        withDeleted: true,
      });
      if (existing) throw new ConflictException('Badge slug already exists');
    }
    Object.assign(badge, dto);
    try {
      return await this.badgesRepository.save(badge);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Badge slug already exists');
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to update badge',
        error,
      );
    }
  }

  async softDeleteBadge(id: string): Promise<void> {
    const badge = await this.findBadge(id);
    await this.badgesRepository.softDelete(badge.id);
  }

  async awardBadge(profileId: string, badgeId: string): Promise<ProfileBadge> {
    await this.findProfile(profileId);
    await this.findBadge(badgeId);

    const existing = await this.profileBadgesRepository.findOne({
      where: { profileId, badgeId },
      withDeleted: true,
    });
    if (existing && !existing.deletedAt) {
      throw new ConflictException('Badge has already been awarded');
    }
    if (existing) {
      await this.profileBadgesRepository.recover(existing);
      return existing;
    }

    return this.profileBadgesRepository.save(
      this.profileBadgesRepository.create({ profileId, badgeId }),
    );
  }

  async removeBadgeFromProfile(
    profileId: string,
    badgeId: string,
  ): Promise<void> {
    const assignment = await this.profileBadgesRepository.findOne({
      where: { profileId, badgeId },
    });
    if (!assignment) return throwNotFound('Profile badge not found');
    await this.profileBadgesRepository.softDelete(assignment.id);
  }

  async findProfileBadges(profileId: string) {
    await this.findProfile(profileId);
    return this.profileBadgesRepository
      .createQueryBuilder('profileBadge')
      .innerJoinAndSelect('profileBadge.badge', 'badge')
      .select([
        'profileBadge.id',
        'profileBadge.profileId',
        'profileBadge.badgeId',
        'profileBadge.createdAt',
        'badge.id',
        'badge.slug',
        'badge.name',
        'badge.description',
      ])
      .where('profileBadge.profileId = :profileId', { profileId })
      .andWhere('profileBadge.deletedAt IS NULL')
      .andWhere('badge.deletedAt IS NULL')
      .orderBy('profileBadge.createdAt', 'DESC')
      .getMany();
  }

  async getStampHistory(profileId: string): Promise<StampTransaction[]> {
    const profile = await this.findProfile(profileId);
    return this.stampTransactionsRepository
      .createQueryBuilder('transaction')
      .select([
        'transaction.id',
        'transaction.playerId',
        'transaction.staffId',
        'transaction.stampsAdded',
        'transaction.notes',
        'transaction.createdAt',
      ])
      .where('transaction.playerId = :userId', { userId: profile.userId })
      .andWhere('transaction.deletedAt IS NULL')
      .orderBy('transaction.createdAt', 'DESC')
      .getMany();
  }

  async findStampTransaction(id: string): Promise<StampTransaction> {
    const transaction = await this.stampTransactionsRepository.findOne({
      where: { id },
    });
    if (!transaction) return throwNotFound('Stamp transaction not found');
    return transaction;
  }

  async scanAndAddStamps(
    dto: ScanStampsDto,
    staffId: string,
  ): Promise<{
    profile: Pick<Profile, 'id' | 'name' | 'currentStamps' | 'completedCards'>;
    transaction: StampTransaction;
  }> {
    if (
      !Number.isInteger(dto.stampsAdded) ||
      dto.stampsAdded < 1 ||
      dto.stampsAdded > 10
    ) {
      throw new BadRequestException('Stamps added must be between 1 and 10');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    let transactionStarted = false;

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      transactionStarted = true;
      const profile = await queryRunner.manager
        .getRepository(Profile)
        .createQueryBuilder('profile')
        .setLock('pessimistic_write')
        .where('profile.qrToken = :qrToken', { qrToken: dto.qrToken })
        .getOne();

      if (!profile) return throwNotFound('Profile not found');
      const total = profile.currentStamps + dto.stampsAdded;
      if (total > 10) {
        throw new BadRequestException(
          'Stamp total cannot exceed 10; complete the current card first',
        );
      }

      const transaction = queryRunner.manager
        .getRepository(StampTransaction)
        .create({
          playerId: profile.userId,
          staffId,
          stampsAdded: dto.stampsAdded,
          notes: dto.notes ?? null,
        });
      await queryRunner.manager.save(transaction);

      profile.currentStamps = total === 10 ? 0 : total;
      if (total === 10) profile.completedCards += 1;
      await queryRunner.manager.save(profile);
      await queryRunner.commitTransaction();
      transactionStarted = false;
      return {
        profile: {
          id: profile.id,
          name: profile.name,
          currentStamps: profile.currentStamps,
          completedCards: profile.completedCards,
        },
        transaction,
      };
    } catch (error) {
      if (transactionStarted) await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findProfile(id: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({ where: { id } });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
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
