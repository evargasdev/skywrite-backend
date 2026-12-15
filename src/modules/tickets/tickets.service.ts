import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { Ticket } from './entities/ticket.entity.js';
import { TicketStatus } from './enum/ticket.enum.js';
import { TicketQueryDto } from './dto/ticket-query.dto.js';
import { QueryCacheService } from '../../common/cache/query-cache.service.js';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketsRepository: Repository<Ticket>,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
    private readonly queryCache: QueryCacheService,
  ) {}

  async create(dto: CreateTicketDto, profileId: string): Promise<Ticket> {
    await this.findProfile(profileId);
    const ticket = this.ticketsRepository.create({
      profileId,
      category: dto.category,
      subject: dto.subject,
      description: dto.description,
    });
    const created = await this.ticketsRepository.save(ticket);
    this.invalidateListCaches();
    return created;
  }

  async findByProfile(
    profileId: string,
    pagination: TicketQueryDto,
  ): Promise<PaginationResponseDto<Ticket>> {
    const { offset, limit, status } = pagination;
    const key = `tickets:profile:${profileId}:${JSON.stringify({ offset, limit, status })}`;
    return this.queryCache.getOrLoad(key, async () => {
      const query = this.ticketsRepository
        .createQueryBuilder('ticket')
        .where('ticket.profileId = :profileId', { profileId });
      if (status) query.andWhere('ticket.status = :status', { status });
      const [data, total] = await query
        .orderBy('ticket.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();
      return { data, total, offset, limit };
    });
  }

  async findAll(
    pagination: TicketQueryDto,
  ): Promise<PaginationResponseDto<Ticket>> {
    const { offset, limit, search, status } = pagination;
    const key = `tickets:list:${JSON.stringify({ offset, limit, search, status })}`;
    return this.queryCache.getOrLoad(key, async () => {
      const query = this.ticketsRepository
        .createQueryBuilder('ticket')
        .leftJoinAndSelect('ticket.profile', 'profile')
        .leftJoinAndSelect('profile.user', 'user')
        .select([
          'ticket.id',
          'ticket.profileId',
          'ticket.category',
          'ticket.subject',
          'ticket.description',
          'ticket.status',
          'ticket.adminReply',
          'ticket.createdAt',
          'profile.id',
          'profile.name',
          'user.id',
          'user.email',
        ]);
      if (search) {
        query.andWhere(
          '(LOWER(ticket.subject) LIKE LOWER(:search) OR LOWER(ticket.description) LIKE LOWER(:search))',
          { search: `%${search}%` },
        );
      }
      if (status) query.andWhere('ticket.status = :status', { status });
      const [data, total] = await query
        .orderBy('ticket.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();
      return { data, total, offset, limit };
    });
  }

  async findOne(id: string): Promise<Ticket> {
    const ticket = await this.ticketsRepository.findOne({ where: { id } });
    if (!ticket) return throwNotFound('Ticket not found');
    return ticket;
  }

  async update(id: string, dto: UpdateTicketDto): Promise<Ticket> {
    const ticket = await this.findOne(id);
    Object.assign(ticket, dto);
    const updated = await this.ticketsRepository.save(ticket);
    this.invalidateListCaches();
    return updated;
  }

  async changeStatus(id: string, status: TicketStatus): Promise<Ticket> {
    const ticket = await this.findOne(id);
    ticket.status = status;
    const updated = await this.ticketsRepository.save(ticket);
    this.invalidateListCaches();
    return updated;
  }

  async reply(id: string, reply: string): Promise<Ticket> {
    const ticket = await this.findOne(id);
    ticket.adminReply = reply;
    if (ticket.status === TicketStatus.OPEN) {
      ticket.status = TicketStatus.IN_PROGRESS;
    }
    const updated = await this.ticketsRepository.save(ticket);
    this.invalidateListCaches();
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    const ticket = await this.findOne(id);
    await this.ticketsRepository.softDelete(ticket.id);
    this.invalidateListCaches();
  }

  private async findProfile(id: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({ where: { id } });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }

  private invalidateListCaches(): void {
    this.queryCache.invalidate('tickets:list');
    this.queryCache.invalidate('tickets:profile');
  }
}
