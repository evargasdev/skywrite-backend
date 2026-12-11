import { PartialType } from '@nestjs/mapped-types';
import { CreateLoyaltyDto } from './create-loyalty.dto.js';

export class UpdateLoyaltyDto extends PartialType(CreateLoyaltyDto) {}
