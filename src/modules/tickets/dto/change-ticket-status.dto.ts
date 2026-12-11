import { IsEnum } from 'class-validator';
import { TicketStatus } from '../enum/ticket.enum.js';

export class ChangeTicketStatusDto {
  @IsEnum(TicketStatus)
  status: TicketStatus;
}
