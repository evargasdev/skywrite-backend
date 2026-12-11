import { IsDecimal, IsNotEmpty, Matches } from 'class-validator';

export class RegisterPaymentDto {
  @IsDecimal({ decimal_digits: '1,2' })
  @IsNotEmpty()
  @Matches(/^\d{1,8}(?:\.\d{1,2})?$/)
  amount: string;
}
