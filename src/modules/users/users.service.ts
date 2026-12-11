import {
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User } from './entities/user.entity.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { PasswordService } from '../auth/services/password.service.js';
import { throwError, throwNotFound } from '../../common/throw-error.js';
import { UserRole } from './enum/user.enum.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly sessionsService: SessionsService,
    private readonly passwordService: PasswordService,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      return throwError(HttpStatus.CONFLICT, 'Email already in use');
    }

    try {
      const passwordHash = await this.passwordService.hashPassword(dto.password);

      const user = this.usersRepository.create({
        email: dto.email,
        passwordHash,
        role: dto.role,
      });

      return await this.usersRepository.save(user);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        return throwError(HttpStatus.CONFLICT, 'Email already in use');
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to create user',
        error,
      );
    }
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findAll(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<User>> {
    const { offset, limit, search } = pagination;
    const query = this.usersRepository.createQueryBuilder('user');
    if (search) {
      query.andWhere('LOWER(user.email) LIKE LOWER(:search)', {
        search: `%${search}%`,
      });
    }
    const [data, total] = await query
      .orderBy('user.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      return throwNotFound(`User with id '${id}' not found`);
    }

    if (dto.email && dto.email !== user.email) {
      const emailOwner = await this.findByEmail(dto.email);
      if (emailOwner) {
        return throwError(HttpStatus.CONFLICT, 'Email already in use');
      }
      user.email = dto.email;
    }

    try {
      return await this.usersRepository.save(user);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        return throwError(HttpStatus.CONFLICT, 'Email already in use');
      }
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to update user',
        error,
      );
    }
  }

  async changeRole(id: string, role: UserRole): Promise<User> {
    const user = await this.findById(id);
    if (!user) return throwNotFound(`User with id '${id}' not found`);
    if (user.role === role) return user;
    user.role = role;
    const updatedUser = await this.usersRepository.save(user);
    await this.sessionsService.revokeByUserId(id);
    return updatedUser;
  }

  async changePassword(
    id: string,
    dto: ChangePasswordDto,
  ): Promise<{ success: true }> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id })
      .getOne();
    if (!user) return throwNotFound(`User with id '${id}' not found`);
    if (
      !(await this.passwordService.comparePassword(
        dto.currentPassword,
        user.passwordHash,
      ))
    ) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    user.passwordHash = await this.passwordService.hashPassword(dto.newPassword);
    await this.usersRepository.save(user);
    await this.sessionsService.revokeByUserId(id);
    return { success: true };
  }

  async softDelete(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      return throwNotFound(`User with id '${id}' not found`);
    }

    try {
      await this.sessionsService.revokeByUserId(id);
      await this.usersRepository.softDelete(id);
      user.deletedAt = new Date();
      return user;
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to delete user',
        error,
      );
    }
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