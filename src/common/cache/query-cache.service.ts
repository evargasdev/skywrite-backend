import { Injectable } from '@nestjs/common';

type CacheEntry = {
  expiresAt: number;
  hasValue: boolean;
  value?: unknown;
  pending?: Promise<unknown>;
};

@Injectable()
export class QueryCacheService {
  private readonly entries = new Map<string, CacheEntry>();
  private readonly ttlMs = 30_000;
  private readonly maxEntries = 1_000;

  getOrLoad<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const now = Date.now();
    this.removeExpiredEntries(now);
    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > now) {
      if (cached.pending) return cached.pending as Promise<T>;
      if (cached.hasValue) return Promise.resolve(cached.value as T);
    }

    const entry: CacheEntry = {
      expiresAt: Number.POSITIVE_INFINITY,
      hasValue: false,
    };
    const pending = loader().then(
      (value) => {
        entry.value = value;
        entry.hasValue = true;
        entry.expiresAt = Date.now() + this.ttlMs;
        delete entry.pending;
        return value;
      },
      (error: unknown) => {
        if (this.entries.get(key) === entry) this.entries.delete(key);
        throw error;
      },
    );
    entry.pending = pending;
    this.evictOldestEntryIfFull();
    this.entries.set(key, entry);
    return pending;
  }

  invalidate(prefix: string): void {
    const keyPrefix = `${prefix}:`;
    for (const key of this.entries.keys()) {
      if (key.startsWith(keyPrefix)) this.entries.delete(key);
    }
  }

  private removeExpiredEntries(now: number): void {
    for (const [key, entry] of this.entries) {
      if (!entry.pending && entry.expiresAt <= now) this.entries.delete(key);
    }
  }

  private evictOldestEntryIfFull(): void {
    if (this.entries.size < this.maxEntries) return;
    const oldestKey = this.entries.keys().next().value;
    if (oldestKey !== undefined) this.entries.delete(oldestKey);
  }
}
