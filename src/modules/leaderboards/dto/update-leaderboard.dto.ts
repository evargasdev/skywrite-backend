import { IsInt, IsOptional, Min } from 'class-validator';

export class UpdateLeaderboardDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  points?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  matchesPlayed?: number;
}
