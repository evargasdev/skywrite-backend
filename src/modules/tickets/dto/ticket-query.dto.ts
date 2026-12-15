import { IsEnum, IsOptional } from 'class-validator';
import { PaginationDto } from '../../../common/shared/dtos/pagination.dto.js';
import { TicketStatus } from '../enum/ticket.enum.js';

export class TicketQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;
}
