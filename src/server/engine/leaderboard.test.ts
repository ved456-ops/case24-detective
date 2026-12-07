import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import { InMemoryDevvitRedisMock } from '../storage/mockRedis.ts';
import { createInvestigationStore } from '../storage/redisStore.ts';
import {
  computeLeaderboardCompositeScore,
  formatPublicDetectiveName,
  parseLeaderboardPagination,
} from './leaderboard.ts';

void describe('Server leaderboard engine & sorted-set persistence (mocked Redis)', () => {
  void it('encodes exact 53-bit safe composite scores preserving higher score -> earlier timestamp ordering', () => {
    const score1000Late = computeLeaderboardCompositeScore(
      1000,
      '2026-12-05T23:59:59.000Z'
    );
    const score999Early = computeLeaderboardCompositeScore(
      999,
      '2026-12-05T00:00:00.000Z'
    );
    assert.ok(Number.isSafeInteger(score1000Late));
    assert.ok(Number.isSafeInteger(score999Early));
    assert.ok(score1000Late > score999Early);

    const tieEarly = computeLeaderboardCompositeScore(
      875,
      '2026-12-05T10:00:00.000Z'
    );
    const tieLaterBy1Ms = computeLeaderboardCompositeScore(
      875,
      '2026-12-05T10:00:00.001Z'
    );
    assert.ok(tieEarly > tieLaterBy1Ms);
    assert.equal(tieEarly - tieLaterBy1Ms, 1);
  });

  void it('sanitizes Reddit usernames cleanly and refuses to leak raw internal user IDs or emails', () => {
    assert.equal(formatPublicDetectiveName('DetectiveAlice'), 'u/DetectiveAlice');
    assert.equal(formatPublicDetectiveName('u/Sleuth_01'), 'u/Sleuth_01');
    assert.equal(formatPublicDetectiveName('/u/CaseHunter'), 'u/CaseHunter');
    assert.equal(formatPublicDetectiveName('t2_secret_internal'), 'Reddit Detective');
    assert.equal(formatPublicDetectiveName('alice@example.com'), 'Reddit Detective');
    assert.equal(formatPublicDetectiveName(undefined), 'Reddit Detective');
    assert.equal(formatPublicDetectiveName('   '), 'Reddit Detective');
  });

  void it('validates pagination query parameters cleanly', () => {
    assert.deepEqual(parseLeaderboardPagination(undefined, undefined), {
      ok: true,
      offset: 0,
      limit: 20,
    });
    assert.deepEqual(parseLeaderboardPagination('10', '25'), {
      ok: true,
      offset: 10,
      limit: 25,
    });
    for (const [offset, limit] of [
      ['-1', '10'],
      ['abc', '10'],
      ['0', '0'],
      ['0', '51'],
      ['0', '-5'],
      ['0', '1.5'],
    ]) {
      assert.equal(parseLeaderboardPagination(offset, limit).ok, false);
    }
  });

  void it('ranks by score -> timestamp -> stable ID, prevents duplicate entries, and paginates accurately', async () => {
    const mock = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(mock);

    // Empty leaderboard check
    const emptyPage = await store.getLeaderboardPage(CASE_01_917, {
      offset: 0,
      limit: 10,
    });
    assert.equal(emptyPage.totalPlayers, 0);
    assert.deepEqual(emptyPage.entries, []);
    assert.equal(emptyPage.hasMore, false);
    assert.equal(emptyPage.currentPlayer, null);

    // Record 5 distinct players exercising score order, timestamp tie-break, and identical-ms tie-break
    const rAlice = await store.recordLeaderboardEntry(CASE_01_917, 't2_alice', {
      displayName: 'u/Alice',
      totalScore: 950,
      grade: 'S',
      verdict: 'SOLVED',
      completedAt: '2026-12-05T10:05:00.000Z',
    });
    assert.equal(rAlice.recorded, true);

    await store.recordLeaderboardEntry(CASE_01_917, 't2_bob', {
      displayName: 'u/Bob',
      totalScore: 950,
      grade: 'S',
      verdict: 'SOLVED',
      completedAt: '2026-12-05T10:02:00.000Z', // earlier than Alice -> ranks above Alice
    });

    await store.recordLeaderboardEntry(CASE_01_917, 't2_charlie', {
      displayName: 'u/Charlie',
      totalScore: 1000,
      grade: 'S',
      verdict: 'SOLVED',
      completedAt: '2026-12-05T10:10:00.000Z', // highest score -> #1
    });

    // Exact same score (875) AND exact same millisecond timestamp -> deterministic stable-ID tie-break
    await store.recordLeaderboardEntry(CASE_01_917, 't2_tie_a', {
      displayName: 'u/TieA',
      totalScore: 875,
      grade: 'A',
      verdict: 'SOLVED',
      completedAt: '2026-12-05T10:15:00.000Z',
    });
    await store.recordLeaderboardEntry(CASE_01_917, 't2_tie_b', {
      displayName: 'u/TieB',
      totalScore: 875,
      grade: 'A',
      verdict: 'SOLVED',
      completedAt: '2026-12-05T10:15:00.000Z',
    });

    // Duplicate record attempt for t2_alice with tampered higher score MUST be ignored (immutable HSETNX)
    const dupAttempt = await store.recordLeaderboardEntry(
      CASE_01_917,
      't2_alice',
      {
        displayName: 'u/AliceFake',
        totalScore: 1000,
        grade: 'S',
        verdict: 'SOLVED',
        completedAt: '2026-12-05T09:00:00.000Z',
      }
    );
    assert.equal(dupAttempt.recorded, false);
    assert.equal(dupAttempt.totalPlayers, 5);
    assert.equal(dupAttempt.rank, 3); // Still #3 behind Charlie (1000) and Bob (950 earlier)

    // Page 1 (limit 2) viewed by t2_tie_a (who is on page 3!)
    const page1 = await store.getLeaderboardPage(CASE_01_917, {
      offset: 0,
      limit: 2,
      currentUserId: 't2_tie_a',
    });
    assert.equal(page1.totalPlayers, 5);
    assert.equal(page1.hasMore, true);
    assert.deepEqual(
      page1.entries.map((e) => [e.rank, e.displayName, e.totalScore]),
      [
        [1, 'u/Charlie', 1000],
        [2, 'u/Bob', 950],
      ]
    );
    // Current player off-page rank still resolved accurately and matches page 3 rank!
    assert.ok(page1.currentPlayer !== null);
    assert.equal(page1.currentPlayer.displayName, 'u/TieA');

    // Full listing verifies deterministic order & exact rank consistency
    const full = await store.getLeaderboardPage(CASE_01_917, {
      offset: 0,
      limit: 10,
      currentUserId: 't2_tie_a',
    });
    assert.equal(full.hasMore, false);
    assert.equal(full.entries.length, 5);
    assert.equal(full.entries[0]?.displayName, 'u/Charlie');
    assert.equal(full.entries[1]?.displayName, 'u/Bob');
    assert.equal(full.entries[2]?.displayName, 'u/Alice');
    // Identical score + timestamp tie-break is deterministic and agrees with zRank!
    const tieAEntry = full.entries.find((e) => e.displayName === 'u/TieA');
    const tieBEntry = full.entries.find((e) => e.displayName === 'u/TieB');
    assert.ok(tieAEntry && tieBEntry);
    assert.equal(tieAEntry.rank, page1.currentPlayer.rank);
    assert.equal(tieAEntry.isCurrentUser, true);
    assert.equal(tieBEntry.isCurrentUser, false);
    const tieBPos = await store.getPlayerLeaderboardEntry(
      CASE_01_917,
      't2_tie_b'
    );
    assert.equal(tieBPos.entry?.rank, tieBEntry.rank);

    // Zero internal user IDs appear anywhere in serialized public leaderboard entries
    const serialized = JSON.stringify(full);
    for (const privateId of [
      't2_alice',
      't2_bob',
      't2_charlie',
      't2_tie_a',
      't2_tie_b',
    ]) {
      assert.equal(serialized.includes(privateId), false);
    }
  });
});
