import { Module } from '@nestjs/common';
import { PreordersService } from './preorders.service.js';
import { PreordersController } from './preorders.controller.js';

@Module({
  controllers: [PreordersController],
  providers: [PreordersService],
})
export class PreordersModule {}
