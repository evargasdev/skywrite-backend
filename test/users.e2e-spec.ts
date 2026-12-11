import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { RolesGuard } from '../src/core/guards/roles.guard.js';
import { UserRole } from '../src/modules/users/enum/user.enum.js';
import { UsersController } from '../src/modules/users/users.controller.js';
import { UsersService } from '../src/modules/users/users.service.js';

describe('Users role management (e2e)', () => {
  let app: INestApplication;
  const usersService = {
    changeRole: vi.fn().mockResolvedValue({
      id: '123e4567-e89b-42d3-a456-426614174000',
      role: UserRole.PLAYER,
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      Object.assign(req, {
        user: {
          userId: '123e4567-e89b-42d3-a456-426614174001',
          role:
            typeof req.headers['x-role'] === 'string'
              ? req.headers['x-role']
              : UserRole.PLAYER,
        },
      });
      next();
    });
    app.useGlobalGuards(new RolesGuard(new Reflector()));
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects role changes from PLAYER and allows them for STAFF', async () => {
    const id = '123e4567-e89b-42d3-a456-426614174000';

    await request(app.getHttpServer())
      .patch(`/users/${id}/role`)
      .send({ role: UserRole.STAFF })
      .expect(403);
    expect(usersService.changeRole).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .patch(`/users/${id}/role`)
      .set('x-role', UserRole.STAFF)
      .send({ role: UserRole.PLAYER })
      .expect(200);
    expect(usersService.changeRole).toHaveBeenCalledWith(id, UserRole.PLAYER);
  });
});
