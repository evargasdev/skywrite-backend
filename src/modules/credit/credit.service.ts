import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { QueryCacheService } from '../../common/cache/query-cache.service.js';
import type { AuthenticatedUser } from '../../core/decorators/current-user.decorator.js';
import { Preorder } from '../preorders/entities/preorder.entity.js';
import { PreorderStatus } from '../preorders/enum/preorder.enum.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { UserRole } from '../users/enum/user.enum.js';
import { CreateCreditTransactionDto } from './dto/create-credit-transaction.dto.js';
import { CreditTransaction } from './entities/credit-transaction.entity.js';
import { CreditTransactionType } from './enum/credit-transaction-type.enum.js';

@Injectable()
export class CreditService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    @InjectRepository(CreditTransaction)
    private readonly creditTransactionsRepository: Repository<CreditTransaction>,
    private readonly queryCache: QueryCacheService,
  ) {}

  async createTransaction(
    profileId: string,
    staffId: string | null,
    dto: CreateCreditTransactionDto,
  ): Promise<{ profile: Profile; transaction: CreditTransaction }> {
    const amountCents = Math.round(dto.amount * 100);
    if (amountCents === 0) {
      throw new BadRequestException('Credit transaction amount cannot be zero');
    }

    if (
      dto.type === CreditTransactionType.PREORDER_PAYMENT &&
      amountCents >= 0
    ) {
      throw new BadRequestException('Preorder payments must debit store credit');
    }

    const result = await this.dataSource.transaction(async (manager) => {
      const profile = await manager
        .getRepository(Profile)
        .createQueryBuilder('profile')
        .setLock('pessimistic_write')
        .where('profile.id = :profileId', { profileId })
        .getOne();
      if (!profile) return throwNotFound('Profile not found');

      const currentBalanceCents = this.toCents(profile.creditBalance);
      const newBalanceCents = currentBalanceCents + amountCents;
      if (newBalanceCents < 0) {
        throw new BadRequestException('Insufficient store credit');
      }
      if (newBalanceCents > 9_999_999_999) {
        throw new BadRequestException('Credit balance exceeds the supported maximum');
      }

      let preorder: Preorder | null = null;
      if (
        dto.type === CreditTransactionType.PREORDER_PAYMENT &&
        dto.preorderId
      ) {
        preorder = await manager
          .getRepository(Preorder)
          .createQueryBuilder('preorder')
          .setLock('pessimistic_write')
          .where('preorder.id = :preorderId', {
            preorderId: dto.preorderId,
          })
          .getOne();
        if (!preorder) return throwNotFound('Preorder not found');
        if (preorder.profileId !== profile.id) {
          throw new BadRequestException(
            'Preorder does not belong to this profile',
          );
        }
        if (
          preorder.status === PreorderStatus.CANCELLED ||
          preorder.status === PreorderStatus.PAID ||
          preorder.status === PreorderStatus.DELIVERED
        ) {
          throw new BadRequestException(
            'Cannot register a credit payment for this preorder',
          );
        }

        const newPaidCents =
          this.toCents(preorder.paidAmount) + Math.abs(amountCents);
        const totalCents = this.toCents(preorder.totalAmount);
        if (newPaidCents > totalCents) {
          throw new BadRequestException('Payment exceeds the preorder total');
        }
        preorder.paidAmount = this.formatCents(newPaidCents);
        preorder.status =
          newPaidCents === totalCents
            ? PreorderStatus.PAID
            : PreorderStatus.PARTIAL;
        await manager.getRepository(Preorder).save(preorder);
      }

      profile.creditBalance = this.formatCents(newBalanceCents);
      const updatedProfile = await manager
        .getRepository(Profile)
        .save(profile);

      const transaction = manager
        .getRepository(CreditTransaction)
        .create({
          profileId: profile.id,
          staffId,
          preorderId: preorder?.id ?? null,
          type: dto.type,
          amount: this.formatSignedCents(amountCents),
          balanceAfter: profile.creditBalance,
          notes: dto.notes ?? null,
        });
      const savedTransaction = await manager
        .getRepository(CreditTransaction)
        .save(transaction);

      return { profile: updatedProfile, transaction: savedTransaction };
    });

    this.queryCache.invalidate('profiles:by-user');
    this.queryCache.invalidate('profiles:list');
    if (result.transaction.preorderId) {
      this.queryCache.invalidate('preorders:list');
      this.queryCache.invalidate('preorders:profile');
    }
    return result;
  }

  async findHistory(
    profileId: string,
    pagination: PaginationDto,
    user: AuthenticatedUser,
  ): Promise<PaginationResponseDto<CreditTransaction>> {
    const profile = await this.profilesRepository.findOne({
      where: { id: profileId },
    });
    if (!profile) return throwNotFound('Profile not found');
    if (
      user.role !== UserRole.STAFF &&
      profile.userId !== user.userId
    ) {
      throw new ForbiddenException('You cannot access this credit history');
    }

    const { offset, limit } = pagination;
    const [data, total] = await this.creditTransactionsRepository.findAndCount({
      where: { profileId },
      order: { createdAt: 'DESC' },
      skip: offset,
      take: limit,
    });
    return { data, total, offset, limit };
  }

  private toCents(amount: string): number {
    if (!/^-?\d{1,8}(?:\.\d{1,2})?$/.test(amount)) {
      throw new BadRequestException('Invalid monetary amount');
    }
    const negative = amount.startsWith('-');
    const [whole, fraction = ''] = (negative ? amount.slice(1) : amount).split(
      '.',
    );
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return negative ? -cents : cents;
  }

  private formatCents(amount: number): string {
    const whole = Math.floor(amount / 100);
    const fraction = String(amount % 100).padStart(2, '0');
    return `${whole}.${fraction}`;
  }

  private formatSignedCents(amount: number): string {
    const sign = amount < 0 ? '-' : '';
    return `${sign}${this.formatCents(Math.abs(amount))}`;
  }
}
