import { PartialType } from '@nestjs/mapped-types';
import { CreateProfileBadgeDto } from './create-profile-badge.dto.js';

export class UpdateProfileBadgeDto extends PartialType(CreateProfileBadgeDto) {}
