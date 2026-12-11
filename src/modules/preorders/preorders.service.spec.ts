import { DataSource, Repository } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { PreorderStatus } from './enum/preorder.enum.js';
import { PreordersService } from './preorders.service.js';

describe('PreordersService.deriveStatus', () => {
  const repository = Object.assign(Object.create(Repository.prototype), {});
  const service = new PreordersService(
    Object.assign(Object.create(DataSource.prototype), {}),
    repository,
    repository,
    repository,
  );

  it.each([
    ['0.00', '25.00', PreorderStatus.RESERVED],
    ['10.00', '25.00', PreorderStatus.PARTIAL],
    ['25.00', '25.00', PreorderStatus.PAID],
    ['0.29', '0.30', PreorderStatus.PARTIAL],
    ['0.29', '0.29', PreorderStatus.PAID],
  ])('derives %s / %s as %s', (paidAmount, totalAmount, expected) => {
    expect(service.deriveStatus(paidAmount, totalAmount)).toBe(expected);
  });
});
