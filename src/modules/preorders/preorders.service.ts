import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { QueryCacheService } from '../../common/cache/query-cache.service.js';
import { Game } from '../games/entities/game.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreatePreorderDto } from './dto/create-preorder.dto.js';
import { RegisterPaymentDto } from './dto/register-payment.dto.js';
import { UpdatePreorderDto } from './dto/update-preorder.dto.js';
import { Preorder } from './entities/preorder.entity.js';
import { PreorderStatus } from './enum/preorder.enum.js';
import { PreorderQueryDto } from './dto/preorder-query.dto.js';

type PreorderPaginationResponse = PaginationResponseDto<Preorder> & {
  pendingTotal: string;
};

@Injectable()
export class PreordersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Preorder)
    private readonly preordersRepository: Repository<Preorder>,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    @InjectRepository(Game)
    private readonly gamesRepository: Repository<Game>,
    private readonly queryCache: QueryCacheService,
  ) {}

  async create(dto: CreatePreorderDto, profileId: string): Promise<Preorder> {
    await this.findProfile(profileId);
    if (dto.gameId) await this.findGame(dto.gameId);
    const preorder = this.preordersRepository.create({
      profileId,
      productName: dto.productName,
      gameId: dto.gameId ?? null,
      totalAmount: this.formatCents(this.toCents(dto.totalAmount)),
      paidAmount: '0.00',
      status: PreorderStatus.RESERVED,
    });
    const created = await this.preordersRepository.save(preorder);
    this.invalidateListCaches();
    return created;
  }

  async findAll(
    pagination: PreorderQueryDto,
  ): Promise<PreorderPaginationResponse> {
    const { offset, limit, search, status } = pagination;
    const key = `preorders:list:${JSON.stringify({ offset, limit, search, status })}`;
    return this.queryCache.getOrLoad(key, async () => {
      const query = this.preordersRepository
        .createQueryBuilder('preorder')
        .leftJoinAndSelect('preorder.profile', 'profile')
        .leftJoinAndSelect('profile.user', 'user')
        .leftJoinAndSelect('preorder.game', 'game')
        .select([
          'preorder.id',
          'preorder.profileId',
          'preorder.productName',
          'preorder.gameId',
          'preorder.totalAmount',
          'preorder.paidAmount',
          'preorder.status',
          'preorder.createdAt',
          'profile.id',
          'profile.name',
          'user.id',
          'user.email',
          'game.id',
          'game.name',
        ]);
      if (search) {
        query.andWhere('LOWER(preorder.productName) LIKE LOWER(:search)', {
          search: `%${search}%`,
        });
      }
      if (status) query.andWhere('preorder.status = :status', { status });
      const [data, total] = await query
        .orderBy('preorder.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();
      const pendingTotal = await this.calculatePendingTotal(search);
      return { data, total, offset, limit, pendingTotal };
    });
  }

  async findByProfile(
    profileId: string,
    pagination: PreorderQueryDto,
  ): Promise<PreorderPaginationResponse> {
    const { offset, limit, status } = pagination;
    const key = `preorders:profile:${profileId}:${JSON.stringify({ offset, limit, status })}`;
    return this.queryCache.getOrLoad(key, async () => {
      const query = this.preordersRepository
        .createQueryBuilder('preorder')
        .where('preorder.profileId = :profileId', { profileId });
      if (status) query.andWhere('preorder.status = :status', { status });
      const [data, total] = await query
        .orderBy('preorder.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();
      const pendingTotal = await this.calculatePendingTotal(undefined, profileId);
      return { data, total, offset, limit, pendingTotal };
    });
  }

  async findOne(id: string): Promise<Preorder> {
    const preorder = await this.preordersRepository.findOne({ where: { id } });
    if (!preorder) return throwNotFound('Preorder not found');
    return preorder;
  }

  async update(id: string, dto: UpdatePreorderDto): Promise<Preorder> {
    const preorder = await this.findOne(id);
    if (
      preorder.status !== PreorderStatus.RESERVED ||
      this.toCents(preorder.paidAmount) > 0
    ) {
      throw new BadRequestException(
        'Only unpaid reserved preorders can be edited',
      );
    }
    if (dto.gameId) await this.findGame(dto.gameId);
    if (dto.productName !== undefined) preorder.productName = dto.productName;
    if (dto.gameId !== undefined) preorder.gameId = dto.gameId;
    if (dto.totalAmount !== undefined) {
      preorder.totalAmount = this.formatCents(this.toCents(dto.totalAmount));
    }
    preorder.status = this.deriveStatus(
      preorder.paidAmount,
      preorder.totalAmount,
    );
    const updated = await this.preordersRepository.save(preorder);
    this.invalidateListCaches();
    return updated;
  }

  async registerPayment(
    id: string,
    dto: RegisterPaymentDto,
  ): Promise<Preorder> {
    const queryRunner = this.dataSource.createQueryRunner();
    let transactionStarted = false;
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      transactionStarted = true;
      const preorder = await queryRunner.manager
        .getRepository(Preorder)
        .createQueryBuilder('preorder')
        .setLock('pessimistic_write')
        .where('preorder.id = :id', { id })
        .getOne();
      if (!preorder) return throwNotFound('Preorder not found');
      if (
        preorder.status === PreorderStatus.CANCELLED ||
        preorder.status === PreorderStatus.DELIVERED
      ) {
        throw new BadRequestException(
          'Cannot register payment for this preorder',
        );
      }
      const paidCents =
        this.toCents(preorder.paidAmount) + this.toCents(dto.amount);
      const totalCents = this.toCents(preorder.totalAmount);
      if (paidCents > totalCents) {
        throw new BadRequestException('Payment exceeds the preorder total');
      }
      preorder.paidAmount = this.formatCents(paidCents);
      preorder.status = this.deriveStatus(
        preorder.paidAmount,
        preorder.totalAmount,
      );
      await queryRunner.manager.save(preorder);
      await queryRunner.commitTransaction();
      transactionStarted = false;
      this.invalidateListCaches();
      return preorder;
    } catch (error) {
      if (transactionStarted) await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  deriveStatus(paidAmount: string, totalAmount: string): PreorderStatus {
    const paid = this.toCents(paidAmount);
    const total = this.toCents(totalAmount);
    if (paid > total) {
      throw new BadRequestException('Payment exceeds the preorder total');
    }
    if (paid === 0) return PreorderStatus.RESERVED;
    if (paid < total) return PreorderStatus.PARTIAL;
    return PreorderStatus.PAID;
  }

  async cancel(id: string): Promise<Preorder> {
    const preorder = await this.findOne(id);
    if (preorder.status === PreorderStatus.DELIVERED) {
      throw new BadRequestException('A delivered preorder cannot be cancelled');
    }
    preorder.status = PreorderStatus.CANCELLED;
    const updated = await this.preordersRepository.save(preorder);
    this.invalidateListCaches();
    return updated;
  }

  async deliver(id: string): Promise<Preorder> {
    const preorder = await this.findOne(id);
    if (
      this.toCents(preorder.paidAmount) < this.toCents(preorder.totalAmount)
    ) {
      throw new BadRequestException(
        'Preorder must be fully paid before delivery',
      );
    }
    if (preorder.status === PreorderStatus.CANCELLED) {
      throw new BadRequestException('A cancelled preorder cannot be delivered');
    }
    preorder.status = PreorderStatus.DELIVERED;
    const updated = await this.preordersRepository.save(preorder);
    this.invalidateListCaches();
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    const preorder = await this.findOne(id);
    await this.preordersRepository.softDelete(preorder.id);
    this.invalidateListCaches();
  }

  private async findProfile(id: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({ where: { id } });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  private async findGame(id: string): Promise<Game> {
    const game = await this.gamesRepository.findOne({ where: { id } });
    if (!game) return throwNotFound('Game not found');
    return game;
  }

  private async calculatePendingTotal(
    search?: string,
    profileId?: string,
  ): Promise<string> {
    const query = this.preordersRepository
      .createQueryBuilder('preorder')
      .select(
        'COALESCE(SUM(GREATEST(preorder.totalAmount - preorder.paidAmount, 0)), 0)',
        'pendingTotal',
      );
    if (search) {
      query.andWhere('LOWER(preorder.productName) LIKE LOWER(:search)', {
        search: `%${search}%`,
      });
    }
    if (profileId) {
      query.andWhere('preorder.profileId = :profileId', { profileId });
    }
    const result = await query.getRawOne<{ pendingTotal: string }>();
    if (!result) throw new Error('Preorder pending total query returned no result');
    return result.pendingTotal;
  }

  private invalidateListCaches(): void {
    this.queryCache.invalidate('preorders:list');
    this.queryCache.invalidate('preorders:profile');
  }

  private toCents(amount: string): number {
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(amount)) {
      throw new BadRequestException('Invalid monetary amount');
    }
    const [whole, fraction = ''] = amount.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (cents > 9_999_999_999) {
      throw new BadRequestException(
        'Monetary amount exceeds the supported maximum',
      );
    }
    return cents;
  }

  private formatCents(amount: number): string {
    const whole = Math.floor(amount / 100);
    const fraction = String(amount % 100).padStart(2, '0');
    return `${whole}.${fraction}`;
  }
}
