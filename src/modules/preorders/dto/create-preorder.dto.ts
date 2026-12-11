import {
  IsDecimal,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { PreorderStatus } from '../enum/preorder.enum.js';

export class CreatePreorderDto {
  @IsUUID()
  @IsNotEmpty()
  profileId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  productName: string;

  @IsOptional()
  @IsUUID()
  @ValidateIf((_, value) => value !== null)
  gameId?: string | null;

  @IsDecimal({ decimal_digits: '1,2' })
  @IsNotEmpty()
  totalAmount: string;

  @IsOptional()
  @IsDecimal({ decimal_digits: '1,2' })
  paidAmount?: string;

  @IsOptional()
  @IsEnum(PreorderStatus)
  status?: PreorderStatus;
}
