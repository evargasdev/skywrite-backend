import { IsNotEmpty, IsUUID } from 'class-validator';

export class LogoutBySessionIdDto {
  @IsNotEmpty()
  @IsUUID()
  sessionId: string;
}
