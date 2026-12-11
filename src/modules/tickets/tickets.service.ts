import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationDto } from '../../common/shared/dtos/pagination.dto.js';
import { PaginationResponseDto } from '../../common/shared/dtos/pagination-response.dto.js';
import { throwNotFound } from '../../common/throw-error.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { Ticket } from './entities/ticket.entity.js';
import { TicketStatus } from './enum/ticket.enum.js';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketsRepository: Repository<Ticket>,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
  ) {}

  async create(dto: CreateTicketDto, profileId: string): Promise<Ticket> {
    await this.findProfile(profileId);
    const ticket = this.ticketsRepository.create({
      profileId,
      category: dto.category,
      subject: dto.subject,
      description: dto.description,
    });
    return this.ticketsRepository.save(ticket);
  }

  async findByProfile(
    profileId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Ticket>> {
    const { offset, limit } = pagination;
    const [data, total] = await this.ticketsRepository.findAndCount({
      where: { profileId },
      order: { createdAt: 'DESC' },
      skip: offset,
      take: limit,
    });
    return { data, total, offset, limit };
  }

  async findAll(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Ticket>> {
    const { offset, limit, search } = pagination;
    const query = this.ticketsRepository.createQueryBuilder('ticket');
    if (search) {
      query.andWhere(
        '(LOWER(ticket.subject) LIKE LOWER(:search) OR LOWER(ticket.description) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }
    const [data, total] = await query
      .orderBy('ticket.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
    return { data, total, offset, limit };
  }

  async findOne(id: string): Promise<Ticket> {
    const ticket = await this.ticketsRepository.findOne({ where: { id } });
    if (!ticket) return throwNotFound('Ticket not found');
    return ticket;
  }

  async update(id: string, dto: UpdateTicketDto): Promise<Ticket> {
    const ticket = await this.findOne(id);
    Object.assign(ticket, dto);
    return this.ticketsRepository.save(ticket);
  }

  async changeStatus(id: string, status: TicketStatus): Promise<Ticket> {
    const ticket = await this.findOne(id);
    ticket.status = status;
    return this.ticketsRepository.save(ticket);
  }

  async reply(id: string, reply: string): Promise<Ticket> {
    const ticket = await this.findOne(id);
    ticket.adminReply = reply;
    if (ticket.status === TicketStatus.OPEN) {
      ticket.status = TicketStatus.IN_PROGRESS;
    }
    return this.ticketsRepository.save(ticket);
  }

  async softDelete(id: string): Promise<void> {
    const ticket = await this.findOne(id);
    await this.ticketsRepository.softDelete(ticket.id);
  }

  private async findProfile(id: string): Promise<Profile> {
    const profile = await this.profilesRepository.findOne({ where: { id } });
    if (!profile) return throwNotFound('Profile not found');
    return profile;
  }
}
