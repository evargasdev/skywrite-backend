import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { CreateSessionDto } from './dto/create-session.dto.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { authConfig, type AuthVariables } from '../../common/config/auth.js';
import { Session } from './entities/session.entity.js';
import { hashToken } from '../../common/helpers.js';
import { throwError, throwNotFound } from '../../common/throw-error.js';
import { PaginationSessionsDto } from './dto/index.js';
import { PaginationResponseDto } from '../../common/shared/dtos/index.js';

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

  async revoke(id: string): Promise<void> {
    try {
      await this.sessionRepository.update(id, {
        revokedAt: new Date(),
      });
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to revoke session',
        error,
      );
    }
  }

  async revokeByUserID(userId: string): Promise<void> {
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
    const { offset = 0, limit = 10, userId } = paginationSessionsDto;

    const query = this.sessionRepository
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.user', 'user')
      .select(['session', 'user.id'])
      .where('session.deletedAt IS NULL')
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
    if (!session) {
      throwNotFound('Session not found');
    }
    return session?.revokedAt !== null;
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
