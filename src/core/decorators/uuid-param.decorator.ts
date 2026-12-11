import { applyDecorators, Param, ParseUUIDPipe } from '@nestjs/common';

export const UuidParam = (name: string) =>
  applyDecorators(Param(name, new ParseUUIDPipe({ version: '4' })));
