import { DataSource, EntityManager, Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Profile } from '../profiles/entities/profile.entity.js';
import { StampTransaction } from './entities/stamp_transaction.entity.js';
import { LoyaltyService } from './loyalty.service.js';

function createService(currentStamps: number) {
  const profile: Profile = {
    id: 'profile-id',
    userId: 'player-id',
    name: 'Player',
    qrToken: 'qr-token',
    currentStamps,
    completedCards: 3,
  } as Profile;

  const queryBuilder = {
    setLock: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    getOne: vi.fn().mockResolvedValue(profile),
  };
  const profileRepository = Object.assign(
    Object.create(Repository.prototype),
    { createQueryBuilder: vi.fn(() => queryBuilder) },
  );
  const transactionRepository = Object.assign(
    Object.create(Repository.prototype),
    {
      create: vi.fn((transaction: Partial<StampTransaction>) => ({
        id: 'transaction-id',
        ...transaction,
      })),
    },
  );
  const manager = Object.assign(Object.create(EntityManager.prototype), {
    getRepository: vi.fn((entity: typeof Profile | typeof StampTransaction) =>
      entity === Profile ? profileRepository : transactionRepository,
    ),
    save: vi.fn(async (entity: unknown) => entity),
  });
  const queryRunner = {
    manager,
    connect: vi.fn(),
    startTransaction: vi.fn(),
    commitTransaction: vi.fn(),
    rollbackTransaction: vi.fn(),
    release: vi.fn(),
  };
  const dataSource = Object.assign(Object.create(DataSource.prototype), {
    createQueryRunner: vi.fn(() => queryRunner),
  });
  const emptyRepository = Object.assign(
    Object.create(Repository.prototype),
    {},
  );
  const service = new LoyaltyService(
    dataSource,
    emptyRepository,
    emptyRepository,
    emptyRepository,
    emptyRepository,
  );

  return {
    service,
    profile,
    queryBuilder,
    transactionRepository,
    manager,
    queryRunner,
  };
}

describe('LoyaltyService.scanAndAddStamps', () => {
  it('locks the profile and completes a card atomically at ten stamps', async () => {
    const {
      service,
      profile,
      queryBuilder,
      transactionRepository,
      manager,
      queryRunner,
    } = createService(7);

    const result = await service.scanAndAddStamps(
      { qrToken: profile.qrToken, stampsAdded: 3, notes: 'Visit' },
      'staff-id',
    );

    expect(queryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(transactionRepository.create).toHaveBeenCalledWith({
      playerId: profile.userId,
      staffId: 'staff-id',
      stampsAdded: 3,
      notes: 'Visit',
    });
    expect(profile.currentStamps).toBe(0);
    expect(profile.completedCards).toBe(4);
    expect(result.profile).not.toHaveProperty('qrToken');
    expect(manager.save).toHaveBeenCalledTimes(2);
    expect(queryRunner.commitTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
    expect(queryRunner.release).toHaveBeenCalledOnce();
  });

  it('rolls back without saving when the stamp total would exceed ten', async () => {
    const { service, profile, manager, queryRunner } = createService(8);

    await expect(
      service.scanAndAddStamps(
        { qrToken: profile.qrToken, stampsAdded: 3 },
        'staff-id',
      ),
    ).rejects.toThrow('Stamp total cannot exceed 10');

    expect(manager.save).not.toHaveBeenCalled();
    expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
    expect(queryRunner.rollbackTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.release).toHaveBeenCalledOnce();
  });

  it('rejects invalid stamp amounts before opening a transaction', async () => {
    const { service, profile, queryRunner } = createService(0);

    await expect(
      service.scanAndAddStamps(
        { qrToken: profile.qrToken, stampsAdded: 0 },
        'staff-id',
      ),
    ).rejects.toThrow('Stamps added must be between 1 and 10');

    expect(queryRunner.connect).not.toHaveBeenCalled();
  });
});
