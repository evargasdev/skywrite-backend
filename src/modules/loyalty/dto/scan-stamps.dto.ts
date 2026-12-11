import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ScanStampsDto {
  @IsUUID('4')
  qrToken: string;

  @IsInt()
  @Min(1)
  @Max(10)
  stampsAdded: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
