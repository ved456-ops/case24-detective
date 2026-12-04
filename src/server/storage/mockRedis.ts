import type { SetOptions } from '@devvit/redis';
import type { DevvitRedisClient } from './redisStore.ts';

/**
 * TEST-ONLY in-memory mock implementing the exact DevvitRedisClient subset
 * of @devvit/redis@0.15.6. Used strictly for local unit and route tests;
 * does NOT constitute live Devvit Redis runtime validation.
 */
export class InMemoryDevvitRedisMock implements DevvitRedisClient {
  readonly strings = new Map<string, string>();
  readonly hashes = new Map<string, Map<string, string>>();

  async get(key: string): Promise<string | undefined> {
    return this.strings.get(key);
  }

  async set(
    key: string,
    value: string,
    options?: SetOptions
  ): Promise<string> {
    const exists = this.strings.has(key);
    if (options?.nx && !options.xx && exists) {
      return '';
    }
    if (options?.xx && !options.nx && !exists) {
      return '';
    }
    this.strings.set(key, value);
    return 'OK';
  }

  async hGetAll(key: string): Promise<Record<string, string>> {
    const map = this.hashes.get(key);
    if (!map) {
      return {};
    }
    return Object.fromEntries(map.entries());
  }

  async hSet(key: string, fieldValues: Record<string, string>): Promise<number> {
    let map = this.hashes.get(key);
    if (!map) {
      map = new Map<string, string>();
      this.hashes.set(key, map);
    }
    let added = 0;
    for (const [field, value] of Object.entries(fieldValues)) {
      if (!map.has(field)) {
        added += 1;
      }
      map.set(field, value);
    }
    return added;
  }

  async hSetNX(key: string, field: string, value: string): Promise<number> {
    let map = this.hashes.get(key);
    if (!map) {
      map = new Map<string, string>();
      this.hashes.set(key, map);
    }
    if (map.has(field)) {
      return 0;
    }
    map.set(field, value);
    return 1;
  }

  async hIncrBy(key: string, field: string, value: number): Promise<number> {
    let map = this.hashes.get(key);
    if (!map) {
      map = new Map<string, string>();
      this.hashes.set(key, map);
    }
    const currentRaw = map.get(field);
    const current = currentRaw !== undefined ? Number.parseInt(currentRaw, 10) : 0;
    if (Number.isNaN(current)) {
      throw new Error('ERR hash value is not an integer');
    }
    const next = current + value;
    map.set(field, String(next));
    return next;
  }

  dumpAllKeys(): string[] {
    return [...this.strings.keys(), ...this.hashes.keys()];
  }
}
