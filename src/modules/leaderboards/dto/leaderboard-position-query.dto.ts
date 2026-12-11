import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class LeaderboardPositionQueryDto {
  @IsOptional()
  @IsUUID('4')
  gameId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  season?: string;
}
