import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { authConfig, type AuthVariables } from '../../common/config/auth.js';
import { hashToken } from '../../common/helpers.js';
import { PaginationResponseDto } from '../../common/shared/dtos/index.js';
import { throwError, throwNotFound } from '../../common/throw-error.js';
import { CreateSessionDto } from './dto/create-session.dto.js';
import { PaginationSessionsDto } from './dto/index.js';
import { Session } from './entities/session.entity.js';

export type RefreshRotationResult =
  | { status: 'invalid' }
  | { status: 'expired' }
  | { status: 'reused' }
  | { status: 'rotated'; userId: string; sessionId: string };

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    @Inject(authConfig.KEY)
    private readonly authConfig: AuthVariables,
  ) {}

  async create(dto: CreateSessionDto): Promise<Session> {
    try {
      const tokenHash = dto.refreshToken
        ? hashToken(dto.refreshToken)
        : dto.tokenHash;

      if (!tokenHash) {
        throwError(
          HttpStatus.BAD_REQUEST,
          'Either refreshToken or tokenHash is required',
        );
      }

      const expiresAt = dto.expiresAt
        ? new Date(dto.expiresAt)
        : this.calculateExpiry();

      const session = this.sessionRepository.create({
        userId: dto.userId,
        tokenHash,
        expiresAt,
      });

      return await this.sessionRepository.save(session);
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to create session',
        error,
      );
    }
  }

  async findById(id: string): Promise<Session | null> {
    try {
      return await this.sessionRepository.findOne({
        where: { id },
        relations: { user: true },
      });
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to find session by ID',
        error,
      );
    }
  }

  async findByTokenHash(tokenHash: string): Promise<Session | null> {
    try {
      return await this.sessionRepository.findOne({
        where: { tokenHash },
        relations: { user: true },
      });
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to find session by token hash',
        error,
      );
    }
  }

  async rotateRefreshToken(
    refreshToken: string,
    replacementRefreshToken: string,
  ): Promise<RefreshRotationResult> {
    const tokenHash = hashToken(refreshToken);

    return this.sessionRepository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(Session);
      const session = await repository
        .createQueryBuilder('session')
        .setLock('pessimistic_write')
        .where('session.tokenHash = :tokenHash', { tokenHash })
        .getOne();

      if (!session) return { status: 'invalid' };

      if (session.revokedAt) {
        await repository.update(
          { userId: session.userId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
        return { status: 'reused' };
      }

      if (!this.isValid(session)) {
        session.revokedAt = new Date();
        await repository.save(session);
        return { status: 'expired' };
      }

      session.revokedAt = new Date();
      await repository.save(session);

      const replacement = repository.create({
        userId: session.userId,
        tokenHash: hashToken(replacementRefreshToken),
        expiresAt: this.calculateExpiry(),
      });
      const savedReplacement = await repository.save(replacement);

      return {
        status: 'rotated',
        userId: session.userId,
        sessionId: savedReplacement.id,
      };
    });
  }

  async isActive(id: string, userId: string): Promise<boolean> {
    const session = await this.sessionRepository.findOne({
      select: { id: true },
      where: {
        id,
        userId,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
    return session !== null;
  }

  async revoke(id: string): Promise<void> {
    const session = await this.findById(id);
    if (!session) return throwNotFound('Session not found');
    if (session.revokedAt) return;
    const result = await this.sessionRepository.update(
      { id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    if (!result.affected) {
      const current = await this.findById(id);
      if (!current) return throwNotFound('Session not found');
      if (current.revokedAt) return;
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to revoke session',
      );
    }
  }

  async revokeByUserId(userId: string): Promise<void> {
    try {
      await this.sessionRepository.update(
        { userId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to revoke all sessions for user',
        error,
      );
    }
  }

  async findActiveByUserId(
    paginationSessionsDto: PaginationSessionsDto,
  ): Promise<PaginationResponseDto<Partial<Session>>> {
    const { offset, limit, userId } = paginationSessionsDto;

    const query = this.sessionRepository
      .createQueryBuilder('session')
      .select([
        'session.id',
        'session.userId',
        'session.expiresAt',
        'session.revokedAt',
        'session.createdAt',
        'session.updatedAt',
      ])
      .where('session.deletedAt IS NULL')
      .andWhere('session.revokedAt IS NULL')
      .andWhere('session.expiresAt > :now', { now: new Date() })
      .orderBy('session.createdAt', 'DESC')
      .skip(offset)
      .take(limit);

    if (userId) {
      query.andWhere('session.userId = :userId', {
        userId,
      });
    }

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
      offset,
      limit,
    };
  }

  async softDeleteByUserId(userId: string): Promise<void> {
    await this.sessionRepository.softDelete({ userId });
  }

  async isRevoked(id: string): Promise<boolean> {
    const session = await this.findById(id);
    if (!session) return throwNotFound('Session not found');
    return session.revokedAt !== null;
  }

  private calculateExpiry(): Date {
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + this.authConfig.refreshTtl);
    return expiresAt;
  }

  isValid(session: Session): boolean {
    if (session.revokedAt) {
      return false;
    }
    if (new Date() > session.expiresAt) {
      return false;
    }
    return true;
  }
}
