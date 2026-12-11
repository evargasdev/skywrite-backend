import { IsOptional, IsUUID } from 'class-validator';

export class RevokeSessionsDto {
  @IsOptional()
  @IsUUID('4')
  userId?: string;
}
