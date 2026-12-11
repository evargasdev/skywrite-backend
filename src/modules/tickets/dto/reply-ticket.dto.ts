import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ReplyTicketDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  reply: string;
}
