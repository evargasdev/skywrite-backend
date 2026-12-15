import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationDto } from '../../../common/shared/dtos/pagination.dto.js';

export class LeaderboardQueryDto extends PaginationDto {
  @IsOptional()
  @IsUUID('4')
  gameId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  season?: string;
}
