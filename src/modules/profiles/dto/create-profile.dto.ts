import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateProfileDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;
}
