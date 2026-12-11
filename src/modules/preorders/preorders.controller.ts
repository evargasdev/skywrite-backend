import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { PreordersService } from './preorders.service.js';
import { CreatePreorderDto } from './dto/create-preorder.dto.js';
import { UpdatePreorderDto } from './dto/update-preorder.dto.js';

@Controller('preorders')
export class PreordersController {
  constructor(private readonly preordersService: PreordersService) {}

  @Post()
  create(@Body() createPreorderDto: CreatePreorderDto) {
    return this.preordersService.create(createPreorderDto);
  }

  @Get()
  findAll() {
    return this.preordersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.preordersService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePreorderDto: UpdatePreorderDto) {
    return this.preordersService.update(+id, updatePreorderDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.preordersService.remove(+id);
  }
}
