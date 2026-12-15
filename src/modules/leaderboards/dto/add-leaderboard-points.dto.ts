import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class AddLeaderboardPointsDto {
  @IsUUID('4')
  @IsNotEmpty()
  gameId: string;

  @IsUUID('4')
  @IsNotEmpty()
  profileId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  season: string;

  @IsInt()
  @Min(0)
  points: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  matchesPlayed?: number;
}
