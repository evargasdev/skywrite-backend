import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Preorder } from '../preorders/entities/preorder.entity.js';
import { Profile } from '../profiles/entities/profile.entity.js';
import { CreditTransaction } from './entities/credit-transaction.entity.js';
import { CreditController } from './credit.controller.js';
import { CreditService } from './credit.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CreditTransaction, Profile, Preorder])],
  controllers: [CreditController],
  providers: [CreditService],
  exports: [CreditService],
})
export class CreditModule {}
