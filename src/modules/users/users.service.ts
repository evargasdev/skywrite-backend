import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User } from './entities/user.entity.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { PasswordService } from '../auth/services/password.service.js';
import { throwError, throwNotFound } from '../../common/throw-error.js';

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

    if (dto.password) {
      user.passwordHash = await this.passwordService.hashPassword(dto.password);
    }
    if (dto.email) user.email = dto.email;
    if (dto.role) user.role = dto.role;

    try {
      return await this.usersRepository.save(user);
    } catch (error) {
      return throwError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Failed to update user',
        error,
      );
    }
  }

  async softDelete(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      return throwNotFound(`User with id '${id}' not found`);
    }

    try {
      await this.sessionsService.revokeByUserID(id);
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
}