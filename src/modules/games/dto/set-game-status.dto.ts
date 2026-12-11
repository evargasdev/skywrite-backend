import { IsBoolean } from 'class-validator';

export class SetGameStatusDto {
  @IsBoolean()
  isActive: boolean;
}
