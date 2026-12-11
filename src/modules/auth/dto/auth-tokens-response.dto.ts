import { User } from '../../users/entities/user.entity.js';

export class AuthTokensResponseDto {
  user: User;

  accessToken: string;

  refreshToken: string;
}
