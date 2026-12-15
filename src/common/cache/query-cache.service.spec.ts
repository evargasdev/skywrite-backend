import { describe, expect, it, vi } from 'vitest';
import { QueryCacheService } from './query-cache.service.js';

describe('QueryCacheService', () => {
  it('shares an in-flight query and caches its result', async () => {
    const cache = new QueryCacheService();
    const loader = vi.fn(async () => {
      await Promise.resolve();
      return ['result'];
    });

    const [first, second] = await Promise.all([
      cache.getOrLoad('players:list:first', loader),
      cache.getOrLoad('players:list:first', loader),
    ]);

    expect(first).toEqual(['result']);
    expect(second).toBe(first);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('expires values after 30 seconds', async () => {
    vi.useFakeTimers();
    try {
      const cache = new QueryCacheService();
      let value = 0;
      const loader = vi.fn(async () => ({ value: ++value }));
      const first = await cache.getOrLoad('players:list:first', loader);

      vi.advanceTimersByTime(30_001);
      const second = await cache.getOrLoad('players:list:first', loader);

      expect(second).not.toEqual(first);
      expect(loader).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('invalidates all keys sharing a namespace', async () => {
    const cache = new QueryCacheService();
    const loader = vi.fn(async (value: string) => value);

    await cache.getOrLoad('tickets:list:first', () => loader('first'));
    await cache.getOrLoad('tickets:list:second', () => loader('second'));
    cache.invalidate('tickets:list');
    await cache.getOrLoad('tickets:list:first', () => loader('first'));

    expect(loader).toHaveBeenCalledTimes(3);
  });

  it('does not cache failed queries', async () => {
    const cache = new QueryCacheService();
    const loader = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('query failed'))
      .mockResolvedValueOnce('recovered');

    await expect(cache.getOrLoad('tickets:list:first', loader)).rejects.toThrow('query failed');
    await expect(cache.getOrLoad('tickets:list:first', loader)).resolves.toBe('recovered');
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
