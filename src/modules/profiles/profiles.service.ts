import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { throwError, throwNotFound } from '../../common/throw-error.js';
import { User } from '../users/entities/user.entity.js';
import { CreateProfileDto } from './dto/create-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { Profile } from './entities/profile.entity.js';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(dto: CreateProfileDto): Promise<Profile> {
    const user = await this.usersRepository.findOne({
      where: { id: dto.userId },
    });
    if (!user) return throwNotFound('User not found');
    try {
      return await this.profilesRepository.save(
        this.profilesRepository.create({ userId: dto.userId, name: dto.name }),
      );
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
    const profile = await this.profilesRepository.findOne({
      where: { userId },
    });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  async findByQrToken(qrToken: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({
      where: { qrToken },
    });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  async findOne(id: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({ where: { id } });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  async update(id: string, dto: UpdateProfileDto): Promise<Profile> {
    const profile = await this.findOne(id);
    if (dto.name !== undefined) profile.name = dto.name;
    return this.profilesRepository.save(profile);
  }

  async softDelete(id: string): Promise<void> {
    const profile = await this.findOne(id);
    await this.profilesRepository.softDelete(profile.id);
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
