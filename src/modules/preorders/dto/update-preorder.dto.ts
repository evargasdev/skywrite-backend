import { PartialType } from '@nestjs/mapped-types';
import { CreatePreorderDto } from './create-preorder.dto.js';

export class UpdatePreorderDto extends PartialType(CreatePreorderDto) {}
