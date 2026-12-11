import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { Game } from '../games/entities/game.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreatePreorderDto } from './dto/create-preorder.dto.js';
import { RegisterPaymentDto } from './dto/register-payment.dto.js';
import { UpdatePreorderDto } from './dto/update-preorder.dto.js';
import { Preorder } from './entities/preorder.entity.js';
import { PreorderStatus } from './enum/preorder.enum.js';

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
    return this.preordersRepository.save(preorder);
  }

  async findAll(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Preorder>> {
    const { offset, limit, search } = pagination;
    const query = this.preordersRepository.createQueryBuilder('preorder');
    if (search) {
      query.andWhere('LOWER(preorder.productName) LIKE LOWER(:search)', {
        search: `%${search}%`,
      });
    }
    const [data, total] = await query
      .orderBy('preorder.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findByProfile(
    profileId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Preorder>> {
    const { offset, limit } = pagination;
    const [data, total] = await this.preordersRepository.findAndCount({
      where: { profileId },
      order: { createdAt: 'DESC' },
      skip: offset,
      take: limit,
    });
    return { data, total, offset, limit };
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
    return this.preordersRepository.save(preorder);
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
    return this.preordersRepository.save(preorder);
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
    return this.preordersRepository.save(preorder);
  }

  async softDelete(id: string): Promise<void> {
    const preorder = await this.findOne(id);
    await this.preordersRepository.softDelete(preorder.id);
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
