import { IsNotEmpty, IsString } from 'class-validator';

export class LogoutByRefreshTokenDto {
  @IsNotEmpty()
  @IsString()
  refreshToken: string;
}
