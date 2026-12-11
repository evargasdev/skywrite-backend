import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateStampTransactionDto {
  @IsUUID()
  @IsNotEmpty()
  playerId: string;

  @IsUUID()
  @IsNotEmpty()
  staffId: string;

  @IsInt()
  stampsAdded: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
