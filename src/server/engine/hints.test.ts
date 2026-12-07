import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import {
  getSequentialHintSnapshot,
  resolveProgressiveHintRequest,
} from './hints.ts';
import {
  createEmptyInvestigationState,
  sanitizeCaseForPlayer,
} from './sanitizer.ts';

void describe('Progressive detective hint engine (sequential delivery & secrecy)', () => {
  void it('unlocks canonical Hints 1 -> 2 -> 3 strictly in sequence without exposing future hints', () => {
    const state = createEmptyInvestigationState('case-01-917');

    // Fresh player sees zero hints in sanitized payload
    const freshSanitized = sanitizeCaseForPlayer(CASE_01_917, state);
    assert.deepEqual(freshSanitized.revealedHints, []);
    assert.equal(freshSanitized.hintPenaltyPoints, 15);
    const freshJson = JSON.stringify(freshSanitized);
    for (const h of CASE_01_917.solution.hints) {
      assert.equal(freshJson.includes(h.title), false);
      assert.equal(freshJson.includes(h.text), false);
    }

    // Unlock Level 1
    const r1 = resolveProgressiveHintRequest(CASE_01_917, state, { level: 1 });
    assert.equal(r1.ok, true);
    if (!r1.ok) return;
    assert.equal(r1.alreadyUnlocked, false);
    assert.equal(r1.hint.id, 'hint-1');
    assert.equal(r1.hint.order, 1);

    const state1 = {
      ...state,
      revealedHintIds: ['hint-1'],
      revealedHintTimestamps: { 'hint-1': '2026-12-05T11:00:00.000Z' },
    };
    const snap1 = getSequentialHintSnapshot(CASE_01_917, state1);
    assert.equal(snap1.currentLevel, 1);
    assert.equal(snap1.nextLevel, 2);
    assert.equal(snap1.allHintsUnlocked, false);
    assert.equal(snap1.revealedHints.length, 1);
    assert.equal(snap1.revealedHints[0]?.levelLabel, 'Gentle Nudge');
    assert.equal(
      snap1.revealedHints[0]?.title,
      CASE_01_917.solution.hints[0]?.title
    );
    assert.equal(
      snap1.revealedHints[0]?.text,
      CASE_01_917.solution.hints[0]?.text
    );

    // Unlock Level 2
    const r2 = resolveProgressiveHintRequest(CASE_01_917, state1, { level: 2 });
    assert.equal(r2.ok, true);
    if (!r2.ok) return;
    assert.equal(r2.alreadyUnlocked, false);
    assert.equal(r2.hint.id, 'hint-2');

    const state2 = {
      ...state1,
      revealedHintIds: ['hint-1', 'hint-2'],
      revealedHintTimestamps: {
        ...state1.revealedHintTimestamps,
        'hint-2': '2026-12-05T11:02:00.000Z',
      },
    };
    const snap2 = getSequentialHintSnapshot(CASE_01_917, state2);
    assert.equal(snap2.currentLevel, 2);
    assert.equal(snap2.nextLevel, 3);
    assert.equal(snap2.revealedHints[1]?.levelLabel, 'Investigative Direction');

    // Unlock Level 3 (via omitted level body {})
    const r3 = resolveProgressiveHintRequest(CASE_01_917, state2, {});
    assert.equal(r3.ok, true);
    if (!r3.ok) return;
    assert.equal(r3.alreadyUnlocked, false);
    assert.equal(r3.hint.id, 'hint-3');

    const state3 = {
      ...state2,
      revealedHintIds: ['hint-1', 'hint-2', 'hint-3'],
      revealedHintTimestamps: {
        ...state2.revealedHintTimestamps,
        'hint-3': '2026-12-05T11:04:00.000Z',
      },
    };
    const snap3 = getSequentialHintSnapshot(CASE_01_917, state3);
    assert.equal(snap3.currentLevel, 3);
    assert.equal(snap3.nextLevel, null);
    assert.equal(snap3.allHintsUnlocked, true);
    assert.equal(snap3.revealedHints[2]?.levelLabel, 'Strong Clue');
  });

  void it('blocks attempts to skip ahead by level or hintId and ignores corrupt out-of-order records', () => {
    const emptyState = createEmptyInvestigationState('case-01-917');

    for (const payload of [
      { level: 2 },
      { level: 3 },
      { hintId: 'hint-2' },
      { hintId: 'hint-3' },
    ]) {
      const skipped = resolveProgressiveHintRequest(
        CASE_01_917,
        emptyState,
        payload
      );
      assert.equal(skipped.ok, false);
      if (skipped.ok) return;
      assert.equal(skipped.httpStatus, 400);
      assert.equal(skipped.code, 'HINT_SEQUENCE_ERROR');
      // Must not leak future hint text
      assert.equal(skipped.message.includes('Cryo-Gel'), false);
      assert.equal(skipped.message.includes('Stairwell'), false);
    }

    // After Level 1, attempting Level 3 must still be rejected
    const afterLevel1 = {
      ...emptyState,
      revealedHintIds: ['hint-1'],
      revealedHintTimestamps: { 'hint-1': '2026-12-05T11:00:00.000Z' },
    };
    const skipTo3 = resolveProgressiveHintRequest(CASE_01_917, afterLevel1, {
      level: 3,
    });
    assert.equal(skipTo3.ok, false);
    if (!skipTo3.ok) {
      assert.equal(skipTo3.code, 'HINT_SEQUENCE_ERROR');
    }

    // Corrupt state containing only hint-2 (missing hint-1) must not leak hint-2
    const corruptOutOfOrder = {
      ...emptyState,
      revealedHintIds: ['hint-2'],
      revealedHintTimestamps: { 'hint-2': '2026-12-05T11:00:00.000Z' },
    };
    const corruptSnap = getSequentialHintSnapshot(
      CASE_01_917,
      corruptOutOfOrder
    );
    assert.deepEqual(corruptSnap.revealedHints, []);
    assert.equal(corruptSnap.currentLevel, 0);
    assert.equal(corruptSnap.nextLevel, 1);
  });

  void it('handles repeated requests idempotently and rejects invalid levels, exhausted hints, and locked cases', () => {
    const state1 = {
      ...createEmptyInvestigationState('case-01-917'),
      revealedHintIds: ['hint-1'],
      revealedHintTimestamps: { 'hint-1': '2026-12-05T11:00:00.000Z' },
    };

    // Repeated Level 1 request returns Level 1 with alreadyUnlocked=true (does NOT unlock Level 2)
    const repeat1 = resolveProgressiveHintRequest(CASE_01_917, state1, {
      level: 1,
    });
    assert.equal(repeat1.ok, true);
    if (repeat1.ok) {
      assert.equal(repeat1.alreadyUnlocked, true);
      assert.equal(repeat1.hint.id, 'hint-1');
    }

    // Invalid levels & malformed payloads
    for (const badBody of [
      { level: 0 },
      { level: -1 },
      { level: 4 },
      { level: 1.5 },
      { level: '1' },
      { hintId: 'hint-999' },
      { level: 1, hintId: 'hint-2' },
      ['hint-1'],
      'invalid',
    ]) {
      const res = resolveProgressiveHintRequest(CASE_01_917, state1, badBody);
      assert.equal(res.ok, false);
      if (!res.ok) {
        assert.equal(res.httpStatus, 400);
      }
    }

    // Exhausted hints with empty request body -> 409 ALL_HINTS_UNLOCKED
    const allUnlocked = {
      ...state1,
      revealedHintIds: ['hint-1', 'hint-2', 'hint-3'],
      revealedHintTimestamps: {
        'hint-1': '2026-12-05T11:00:00.000Z',
        'hint-2': '2026-12-05T11:01:00.000Z',
        'hint-3': '2026-12-05T11:02:00.000Z',
      },
    };
    const exhausted = resolveProgressiveHintRequest(CASE_01_917, allUnlocked, {});
    assert.equal(exhausted.ok, false);
    if (!exhausted.ok) {
      assert.equal(exhausted.httpStatus, 409);
      assert.equal(exhausted.code, 'ALL_HINTS_UNLOCKED');
    }

    // Locked case -> 409 CASE_LOCKED
    const locked = { ...state1, isLocked: true };
    const lockedRes = resolveProgressiveHintRequest(CASE_01_917, locked, {
      level: 2,
    });
    assert.equal(lockedRes.ok, false);
    if (!lockedRes.ok) {
      assert.equal(lockedRes.httpStatus, 409);
      assert.equal(lockedRes.code, 'CASE_LOCKED');
    }
  });
});
