import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateProfileBadgeDto {
  @IsUUID()
  @IsNotEmpty()
  profileId: string;

  @IsUUID()
  @IsNotEmpty()
  badgeId: string;
}
