import { PartialType } from '@nestjs/mapped-types';
import { CreateStampTransactionDto } from './create-stamp-transaction.dto.js';

export class UpdateStampTransactionDto extends PartialType(CreateStampTransactionDto) {}
