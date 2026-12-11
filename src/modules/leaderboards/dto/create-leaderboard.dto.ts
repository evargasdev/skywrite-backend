import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateLeaderboardDto {
  @IsUUID()
  @IsNotEmpty()
  gameId: string;

  @IsUUID()
  @IsNotEmpty()
  profileId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  season: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  points?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  matchesPlayed?: number;
}
