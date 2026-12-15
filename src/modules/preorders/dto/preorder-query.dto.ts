import { IsEnum, IsOptional } from 'class-validator';
import { PaginationDto } from '../../../common/shared/dtos/pagination.dto.js';
import { PreorderStatus } from '../enum/preorder.enum.js';

export class PreorderQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(PreorderStatus)
  status?: PreorderStatus;
}
