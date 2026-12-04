import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import { InMemoryDevvitRedisMock } from './mockRedis.ts';
import {
  buildCaseRedisKeys,
  createInvestigationStore,
} from './redisStore.ts';

void describe('Devvit Redis persistence store (mocked DevvitRedisClient)', () => {
  void it('handles missing keys safely by returning clean initial state', async () => {
    const mock = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(mock);

    const state = await store.getState(CASE_01_917, 't2_player1');
    assert.equal(state.caseId, 'case-01-917');
    assert.equal(state.startedAt, null);
    assert.equal(state.updatedAt, null);
    assert.deepEqual(state.inspectedEvidenceIds, []);
    assert.deepEqual(state.discoveredContradictionIds, []);
    assert.equal(state.wrongLinkAttempts, 0);
    assert.deepEqual(state.revealedHintIds, []);
    assert.equal(state.isLocked, false);
  });

  void it('persists inspected evidence, contradictions, hints, and wrong attempts atomically without duplicate rewards', async () => {
    const mock = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(mock);

    const firstInspect = await store.recordEvidenceInspection(
      CASE_01_917,
      't2_player1',
      'ev-door-log',
      '2026-12-04T10:00:00.000Z'
    );
    assert.equal(firstInspect.alreadyInspected, false);
    assert.equal(firstInspect.inspectedAt, '2026-12-04T10:00:00.000Z');
    assert.deepEqual(firstInspect.state.inspectedEvidenceIds, ['ev-door-log']);
    assert.equal(firstInspect.state.startedAt, '2026-12-04T10:00:00.000Z');

    // Duplicate inspection must preserve original timestamp and signal alreadyInspected=true
    const repeatInspect = await store.recordEvidenceInspection(
      CASE_01_917,
      't2_player1',
      'ev-door-log',
      '2026-12-04T10:05:00.000Z'
    );
    assert.equal(repeatInspect.alreadyInspected, true);
    assert.equal(repeatInspect.inspectedAt, '2026-12-04T10:00:00.000Z');
    assert.equal(repeatInspect.state.inspectedEvidenceIds.length, 1);

    // Contradiction discovery + duplicate protection
    const firstContra = await store.recordContradictionDiscovery(
      CASE_01_917,
      't2_player1',
      'c-alibi',
      '2026-12-04T10:06:00.000Z'
    );
    assert.equal(firstContra.alreadyDiscovered, false);
    assert.deepEqual(firstContra.state.discoveredContradictionIds, ['c-alibi']);

    const repeatContra = await store.recordContradictionDiscovery(
      CASE_01_917,
      't2_player1',
      'c-alibi',
      '2026-12-04T10:07:00.000Z'
    );
    assert.equal(repeatContra.alreadyDiscovered, true);
    assert.equal(repeatContra.discoveredAt, '2026-12-04T10:06:00.000Z');
    assert.equal(repeatContra.state.discoveredContradictionIds.length, 1);

    // Hint reveal + duplicate protection
    const firstHint = await store.recordHintReveal(
      CASE_01_917,
      't2_player1',
      'hint-1',
      '2026-12-04T10:08:00.000Z'
    );
    assert.equal(firstHint.alreadyRevealed, false);
    const repeatHint = await store.recordHintReveal(
      CASE_01_917,
      't2_player1',
      'hint-1',
      '2026-12-04T10:09:00.000Z'
    );
    assert.equal(repeatHint.alreadyRevealed, true);

    // Wrong link attempts increment atomically
    const afterWrong1 = await store.incrementWrongLinkAttempts(
      CASE_01_917,
      't2_player1',
      '2026-12-04T10:10:00.000Z'
    );
    const afterWrong2 = await store.incrementWrongLinkAttempts(
      CASE_01_917,
      't2_player1',
      '2026-12-04T10:11:00.000Z'
    );
    assert.equal(afterWrong1.wrongLinkAttempts, 1);
    assert.equal(afterWrong2.wrongLinkAttempts, 2);

    // Verify zero hidden solution values are stored anywhere in player Redis keys
    const allStoredValues = JSON.stringify([
      ...mock.strings.entries(),
      ...[...mock.hashes.entries()].map(([k, m]) => [k, [...m.entries()]]),
    ]);
    assert.equal(allStoredValues.includes('suspect-sarah'), false);
    assert.equal(allStoredValues.includes('Kestrel'), false);
    assert.equal(allStoredValues.includes('Amber Cryo-Gel'), false);
  });

  void it('isolates investigation state strictly per userId and rejects invalid key identifiers', async () => {
    const mock = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(mock);

    await store.recordEvidenceInspection(
      CASE_01_917,
      't2_alice',
      'ev-forensics',
      '2026-12-04T10:00:00.000Z'
    );

    const bobState = await store.getState(CASE_01_917, 't2_bob');
    assert.deepEqual(bobState.inspectedEvidenceIds, []);

    assert.throws(
      () => buildCaseRedisKeys('case-01-917', 'bad:user:injection'),
      /Invalid userId/
    );
    await assert.rejects(
      () => store.recordEvidenceInspection(CASE_01_917, 't2_alice', 'ev-fake'),
      /Unknown evidenceId/
    );
  });

  void it('recovers safely from malformed, negative, or stale Redis records', async () => {
    const mock = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(mock);
    const keys = buildCaseRedisKeys('case-01-917', 't2_corrupt');

    await mock.hSet(keys.meta, {
      startedAt: 'not-a-date',
      updatedAt: '',
      wrongLinkAttempts: '-42',
    });
    await mock.hSet(keys.inspected, {
      'ev-door-log': '2026-12-04T10:00:00.000Z',
      'ev-stale-deleted': '2026-12-04T10:00:00.000Z',
    });
    await mock.hSet(keys.contradictions, {
      'c-bogus': 'bad-ts',
      'c-method': 'corrupt-ts',
    });

    const state = await store.getState(CASE_01_917, 't2_corrupt');
    assert.equal(state.startedAt, null);
    assert.equal(state.updatedAt, null);
    assert.equal(state.wrongLinkAttempts, 0);
    assert.deepEqual(state.inspectedEvidenceIds, ['ev-door-log']);
    assert.deepEqual(state.discoveredContradictionIds, ['c-method']);
    assert.equal(state.discoveredContradictionTimestamps['c-method'], '');
  });

  void it('enforces atomic SET NX accusation lock primitive preserved for Phase 5', async () => {
    const mock = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(mock);

    const first = await store.tryAcquireAccusationLock(
      CASE_01_917,
      't2_player1',
      '2026-12-04T10:20:00.000Z'
    );
    const second = await store.tryAcquireAccusationLock(
      CASE_01_917,
      't2_player1',
      '2026-12-04T10:20:01.000Z'
    );

    assert.equal(first, true);
    assert.equal(second, false);

    const state = await store.getState(CASE_01_917, 't2_player1');
    assert.equal(state.isLocked, true);
  });
});
