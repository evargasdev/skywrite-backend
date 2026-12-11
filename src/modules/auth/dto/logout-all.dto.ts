import { IsOptional, IsUUID } from 'class-validator';

export class LogoutAllDto {
  @IsOptional()
  @IsUUID()
  userId?: string;
}
