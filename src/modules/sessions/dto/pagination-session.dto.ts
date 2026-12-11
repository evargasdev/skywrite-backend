import { IsOptional, IsUUID } from 'class-validator';
import { PaginationDto } from "../../../common/shared/dtos/index.js";

export class PaginationSessionsDto extends PaginationDto {
    @IsOptional()
    @IsUUID()
    userId: string;
}
