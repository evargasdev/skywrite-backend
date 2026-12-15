import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  NotEquals,
} from 'class-validator';
import { CreditTransactionType } from '../enum/credit-transaction-type.enum.js';

export class CreateCreditTransactionDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @NotEquals(0)
  @Min(-99_999_999.99)
  @Max(99_999_999.99)
  amount: number;

  @IsEnum(CreditTransactionType)
  type: CreditTransactionType;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  notes?: string;

  @IsOptional()
  @IsUUID('4')
  preorderId?: string;
}
