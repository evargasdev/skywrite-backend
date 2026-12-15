import {
  IsDecimal,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreatePreorderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  productName: string;

  @IsOptional()
  @IsUUID('4')
  @ValidateIf((_, value) => value !== null)
  gameId?: string | null;

  @IsOptional()
  @IsUUID('4')
  profileId?: string;

  @IsDecimal({ decimal_digits: '1,2' })
  @Matches(/^\d{1,8}(?:\.\d{1,2})?$/)
  totalAmount: string;
}
