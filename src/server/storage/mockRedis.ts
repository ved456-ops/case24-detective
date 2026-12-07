import type { SetOptions, ZMember, ZRangeOptions } from '@devvit/redis';
import type { DevvitRedisClient } from './redisStore.ts';

/**
 * TEST-ONLY in-memory mock implementing the exact DevvitRedisClient subset
 * of @devvit/redis@0.15.6. Used strictly for local unit and route tests;
 * does NOT constitute live Devvit Redis runtime validation.
 */
export class InMemoryDevvitRedisMock implements DevvitRedisClient {
  readonly strings = new Map<string, string>();
  readonly hashes = new Map<string, Map<string, string>>();
  readonly zsets = new Map<string, Map<string, number>>();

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

  async hGet(key: string, field: string): Promise<string | undefined> {
    return this.hashes.get(key)?.get(field);
  }

  async hMGet(key: string, fields: string[]): Promise<(string | null)[]> {
    const map = this.hashes.get(key);
    return fields.map((field) => {
      const value = map?.get(field);
      return value !== undefined ? value : null;
    });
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

  private getSortedEntriesAsc(key: string): { member: string; score: number }[] {
    const map = this.zsets.get(key);
    if (!map) {
      return [];
    }
    return [...map.entries()]
      .map(([member, score]) => ({ member, score }))
      .sort((a, b) => {
        if (a.score !== b.score) {
          return a.score - b.score;
        }
        return a.member < b.member ? -1 : a.member > b.member ? 1 : 0;
      });
  }

  async zAdd(key: string, ...members: ZMember[]): Promise<number> {
    let map = this.zsets.get(key);
    if (!map) {
      map = new Map<string, number>();
      this.zsets.set(key, map);
    }
    let added = 0;
    for (const item of members) {
      if (!map.has(item.member)) {
        added += 1;
      }
      map.set(item.member, item.score);
    }
    return added;
  }

  async zCard(key: string): Promise<number> {
    return this.zsets.get(key)?.size ?? 0;
  }

  async zRank(key: string, member: string): Promise<number | undefined> {
    const sorted = this.getSortedEntriesAsc(key);
    const idx = sorted.findIndex((entry) => entry.member === member);
    return idx === -1 ? undefined : idx;
  }

  async zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: ZRangeOptions
  ): Promise<{ member: string; score: number }[]> {
    const sorted = this.getSortedEntriesAsc(key);
    const ordered = options?.reverse ? [...sorted].reverse() : sorted;
    const len = ordered.length;
    if (len === 0) {
      return [];
    }

    const startNum = typeof start === 'number' ? start : Number(start);
    const stopNum = typeof stop === 'number' ? stop : Number(stop);

    const normalizedStart = Math.max(0, startNum < 0 ? len + startNum : startNum);
    const normalizedStop = Math.min(
      len - 1,
      stopNum < 0 ? len + stopNum : stopNum
    );
    if (normalizedStart > normalizedStop || normalizedStart >= len) {
      return [];
    }
    return ordered.slice(normalizedStart, normalizedStop + 1);
  }

  dumpAllKeys(): string[] {
    return [
      ...this.strings.keys(),
      ...this.hashes.keys(),
      ...this.zsets.keys(),
    ];
  }
}
