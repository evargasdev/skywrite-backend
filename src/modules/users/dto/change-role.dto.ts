import { IsEnum } from 'class-validator';
import { UserRole } from '../enum/user.enum.js';

export class ChangeRoleDto {
  @IsEnum(UserRole)
  role: UserRole;
}
