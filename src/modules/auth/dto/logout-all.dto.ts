import { IsNotEmpty, IsUUID } from 'class-validator';

export class LogoutAllDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;
}
