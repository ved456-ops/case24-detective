import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../../server/cases/case-01-917.ts';
import { buildFinalVerdictResult } from '../../server/engine/accusation.ts';
import {
  createEmptyInvestigationState,
  getTimelineEventsUnlockedByEvidence,
  sanitizeCaseForPlayer,
  shapeInspectedEvidence,
  toPlayerProgress,
} from '../../server/engine/sanitizer.ts';
import {
  createInitialInvestigationState,
  findExistingDiscoveredPair,
  investigationReducer,
  mergeTimelineEvents,
} from './investigationState.ts';

void describe('Phase 4 client investigation state reducer & timeline/duplicate helpers', () => {
  void it('merges newly unlocked timeline events in chronological order without duplicates', () => {
    const fresh = sanitizeCaseForPlayer(CASE_01_917, null);
    const e2Events = getTimelineEventsUnlockedByEvidence(
      CASE_01_917,
      'ev-door-log'
    );
    const merged = mergeTimelineEvents(fresh.timeline, e2Events);

    assert.equal(merged.length, fresh.timeline.length + e2Events.length);
    const idx913 = merged.findIndex((e) => e.timestamp === '9:13:10 PM');
    const idx917 = merged.findIndex((e) => e.timestamp === '9:17:04 PM');
    const idx91752 = merged.findIndex((e) => e.timestamp === '9:17:52 PM');
    const idx91820 = merged.findIndex((e) => e.timestamp === '9:18:20 PM');

    assert.ok(idx913 < idx917);
    assert.ok(idx917 < idx91752);
    assert.ok(idx91752 < idx91820);

    // Re-merging identical events does not create duplicates
    const deduped = mergeTimelineEvents(merged, e2Events);
    assert.equal(deduped.length, merged.length);
  });

  void it('updates evidence findings, timeline, contradictions, and prevents duplicate selections strictly from server payloads', () => {
    const serverEmpty = createEmptyInvestigationState('case-01-917');
    let state = investigationReducer(createInitialInvestigationState(), {
      type: 'LOAD_SUCCESS',
      payload: {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(CASE_01_917, serverEmpty),
        progress: toPlayerProgress(CASE_01_917, serverEmpty),
        finalVerdict: null,
      },
    });

    assert.equal(state.status, 'ready');
    assert.equal(state.caseData?.evidence.length, 6);
    assert.equal(state.caseData?.timeline.length, 6);

    // Inspect E2 via server response payload
    const e2Item = CASE_01_917.evidence.find((e) => e.id === 'ev-door-log');
    assert.ok(e2Item);
    const stateAfterE2 = {
      ...serverEmpty,
      inspectedEvidenceIds: ['ev-door-log'],
      inspectedEvidenceTimestamps: {
        'ev-door-log': '2026-12-04T15:01:00.000Z',
      },
    };
    state = investigationReducer(state, {
      type: 'INSPECT_SUCCESS',
      payload: {
        caseId: 'case-01-917',
        alreadyInspected: false,
        evidence: shapeInspectedEvidence(e2Item, '2026-12-04T15:01:00.000Z'),
        unlockedTimelineEvents: getTimelineEventsUnlockedByEvidence(
          CASE_01_917,
          'ev-door-log'
        ),
        progress: toPlayerProgress(CASE_01_917, stateAfterE2),
      },
    });

    assert.equal(state.progress?.evidence.inspectedCount, 1);
    assert.equal(state.caseData?.timeline.length, 8);
    assert.equal(state.lastInspectNotice?.newlyUnlockedCount, 2);

    // Selecting statement from Suspects switches to Board and keeps selection
    state = investigationReducer(state, {
      type: 'CHALLENGE_STATEMENT_ON_BOARD',
      statementId: 'sarah-s1',
    });
    assert.equal(state.activeTab, 'board');
    assert.equal(state.boardStatementId, 'sarah-s1');

    // Mismatch records neutral feedback without altering discoveredContradictions
    state = investigationReducer(state, {
      type: 'CONTRADICT_SUCCESS',
      payload: {
        caseId: 'case-01-917',
        matched: false,
        alreadyDiscovered: false,
        contradictionId: null,
        statementId: 'miller-s1',
        evidenceId: 'ev-door-log',
        deductionSummary: null,
        confrontationResponse: null,
        feedback:
          'No direct contradiction established. This evidence does not directly refute the selected statement.',
        progress: toPlayerProgress(CASE_01_917, {
          ...stateAfterE2,
          wrongLinkAttempts: 1,
        }),
      },
    });
    assert.equal(state.contradictionFeedback?.kind, 'mismatch');
    assert.equal(state.caseData?.discoveredContradictions.length, 0);
    assert.equal(state.progress?.contradictions.wrongAttempts, 1);

    // Confirmed contradiction updates suspect statement, pins red-string link, and detects duplicate pair
    const cAlibi = CASE_01_917.solution.contradictions[0];
    assert.ok(cAlibi);
    const stateAfterC1 = {
      ...stateAfterE2,
      discoveredContradictionIds: [cAlibi.id],
      discoveredContradictionTimestamps: {
        [cAlibi.id]: '2026-12-04T15:02:00.000Z',
      },
    };
    state = investigationReducer(state, {
      type: 'CONTRADICT_SUCCESS',
      payload: {
        caseId: 'case-01-917',
        matched: true,
        alreadyDiscovered: false,
        contradictionId: cAlibi.id,
        statementId: cAlibi.statementId,
        evidenceId: cAlibi.evidenceId,
        deductionSummary: cAlibi.deductionSummary,
        confrontationResponse: cAlibi.confrontationResponse,
        feedback: 'Contradiction verified and linked on your investigation board.',
        progress: toPlayerProgress(CASE_01_917, stateAfterC1),
      },
    });

    assert.equal(state.contradictionFeedback?.kind, 'matched');
    assert.equal(state.caseData?.discoveredContradictions.length, 1);
    const sarah = state.caseData?.suspects.find((s) => s.id === 'suspect-sarah');
    const sarahS1 = sarah?.statements.find((s) => s.id === 'sarah-s1');
    assert.equal(sarahS1?.contradicted, true);
    assert.equal(sarahS1?.confrontationResponse, cAlibi.confrontationResponse);

    const dup = findExistingDiscoveredPair(
      state.caseData,
      'sarah-s1',
      'ev-door-log'
    );
    assert.ok(dup !== null);
    assert.equal(dup.id, 'c-alibi');
  });

  void it('marks progress as locked when server returns 409 CASE_LOCKED', () => {
    const serverEmpty = createEmptyInvestigationState('case-01-917');
    let state = investigationReducer(createInitialInvestigationState(), {
      type: 'LOAD_SUCCESS',
      payload: {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(CASE_01_917, serverEmpty),
        progress: toPlayerProgress(CASE_01_917, serverEmpty),
        finalVerdict: null,
      },
    });

    state = investigationReducer(state, {
      type: 'CONTRADICT_ERROR',
      error: {
        status: 409,
        code: 'CASE_LOCKED',
        message: 'This case investigation is locked and cannot be modified.',
      },
    });

    assert.equal(state.progress?.isLocked, true);
    assert.equal(state.contradictionFeedback?.kind, 'error');
    if (state.contradictionFeedback?.kind === 'error') {
      assert.equal(state.contradictionFeedback.code, 'CASE_LOCKED');
    }
  });

  void it('manages accusation selection, stores server finalVerdict on ACCUSE_SUCCESS, and restores verdict on reload', () => {
    const serverEmpty = createEmptyInvestigationState('case-01-917');
    let state = investigationReducer(createInitialInvestigationState(), {
      type: 'LOAD_SUCCESS',
      payload: {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(CASE_01_917, serverEmpty),
        progress: toPlayerProgress(CASE_01_917, serverEmpty),
        finalVerdict: null,
      },
    });

    state = investigationReducer(state, {
      type: 'SELECT_ACCUSE_SUSPECT',
      suspectId: 'suspect-sarah',
    });
    state = investigationReducer(state, {
      type: 'TOGGLE_ACCUSE_EVIDENCE',
      evidenceId: 'ev-forensics',
    });
    state = investigationReducer(state, {
      type: 'TOGGLE_ACCUSE_EVIDENCE',
      evidenceId: 'ev-door-log',
    });
    // Third exhibit is ignored while 2 are selected
    state = investigationReducer(state, {
      type: 'TOGGLE_ACCUSE_EVIDENCE',
      evidenceId: 'ev-vault-sop',
    });
    assert.deepEqual(state.accuseEvidenceIds, ['ev-forensics', 'ev-door-log']);

    const lockedMetrics = {
      inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
      discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
      revealedHintIds: [],
      wrongLinkAttempts: 0,
    };
    const verdict = buildFinalVerdictResult(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      lockedMetrics,
      '2026-12-05T10:15:00.000Z'
    );
    const lockedProgress = toPlayerProgress(CASE_01_917, {
      ...serverEmpty,
      ...lockedMetrics,
      isLocked: true,
    });

    state = investigationReducer(state, {
      type: 'ACCUSE_SUCCESS',
      payload: {
        caseId: 'case-01-917',
        verdict,
        progress: lockedProgress,
      },
    });
    assert.equal(state.finalVerdict?.score.totalScore, 1000);
    assert.equal(state.progress?.isLocked, true);
    assert.equal(state.activeTab, 'accuse');

    // Fresh reload with server finalVerdict opens directly on Case Report tab
    const reloadedState = investigationReducer(
      createInitialInvestigationState(),
      {
        type: 'LOAD_SUCCESS',
        payload: {
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, {
            ...serverEmpty,
            ...lockedMetrics,
            isLocked: true,
          }),
          progress: lockedProgress,
          finalVerdict: verdict,
        },
      }
    );
    assert.equal(reloadedState.activeTab, 'accuse');
    assert.equal(reloadedState.finalVerdict?.score.grade, 'S');
  });

  void it('manages progressive hint unlocking, deduplicates revealed hints in order, and distinguishes 409 error codes', () => {
    const emptyServer = createEmptyInvestigationState('case-01-917');
    let state = investigationReducer(createInitialInvestigationState(), {
      type: 'LOAD_SUCCESS',
      payload: {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(CASE_01_917, emptyServer),
        progress: toPlayerProgress(CASE_01_917, emptyServer),
        finalVerdict: null,
      },
    });

    state = investigationReducer(state, { type: 'HINT_REQUEST_START' });
    assert.equal(state.requestingHint, true);

    const after1Server = {
      ...emptyServer,
      revealedHintIds: ['hint-1'],
      revealedHintTimestamps: { 'hint-1': '2026-12-05T11:00:00.000Z' },
    };
    const hint1 = {
      id: 'hint-1',
      order: 1,
      levelLabel: 'Gentle Nudge',
      title: CASE_01_917.solution.hints[0]?.title ?? '',
      text: CASE_01_917.solution.hints[0]?.text ?? '',
      revealedAt: '2026-12-05T11:00:00.000Z',
    };
    state = investigationReducer(state, {
      type: 'HINT_REQUEST_SUCCESS',
      payload: {
        caseId: 'case-01-917',
        alreadyUnlocked: false,
        hint: hint1,
        currentLevel: 1,
        maxHints: 3,
        nextLevel: 2,
        allHintsUnlocked: false,
        hintPenaltyPoints: 15,
        progress: toPlayerProgress(CASE_01_917, after1Server),
      },
    });
    assert.equal(state.requestingHint, false);
    assert.equal(state.caseData?.revealedHints.length, 1);
    assert.equal(state.lastUnlockedHintId, 'hint-1');

    // Duplicate delivery keeps single entry
    state = investigationReducer(state, {
      type: 'HINT_REQUEST_SUCCESS',
      payload: {
        caseId: 'case-01-917',
        alreadyUnlocked: true,
        hint: hint1,
        currentLevel: 1,
        maxHints: 3,
        nextLevel: 2,
        allHintsUnlocked: false,
        hintPenaltyPoints: 15,
        progress: toPlayerProgress(CASE_01_917, after1Server),
      },
    });
    assert.equal(state.caseData?.revealedHints.length, 1);

    // 409 ALL_HINTS_UNLOCKED must NOT lock the investigation
    state = investigationReducer(state, {
      type: 'HINT_REQUEST_ERROR',
      error: {
        status: 409,
        code: 'ALL_HINTS_UNLOCKED',
        message: 'All 3 progressive hints have already been unlocked.',
      },
    });
    assert.equal(state.progress?.isLocked, false);
    assert.equal(state.hintError?.code, 'ALL_HINTS_UNLOCKED');

    // 409 CASE_LOCKED DOES mark the investigation locked
    state = investigationReducer(state, {
      type: 'HINT_REQUEST_ERROR',
      error: {
        status: 409,
        code: 'CASE_LOCKED',
        message: 'Locked.',
      },
    });
    assert.equal(state.progress?.isLocked, true);
  });

  void it('tracks leaderboard loading/ready/error states and syncs verified rank onto finalVerdict', () => {
    const emptyServer = createEmptyInvestigationState('case-01-917');
    const verdict = buildFinalVerdictResult(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      {
        inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
        discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
        revealedHintIds: [],
        wrongLinkAttempts: 0,
      },
      '2026-12-05T10:15:00.000Z'
    );

    let state = investigationReducer(createInitialInvestigationState(), {
      type: 'LOAD_SUCCESS',
      payload: {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(CASE_01_917, emptyServer),
        progress: toPlayerProgress(CASE_01_917, emptyServer),
        finalVerdict: verdict,
      },
    });

    state = investigationReducer(state, {
      type: 'LEADERBOARD_LOAD_START',
      offset: 0,
    });
    assert.equal(state.leaderboardStatus, 'loading');

    state = investigationReducer(state, {
      type: 'LEADERBOARD_LOAD_SUCCESS',
      payload: {
        isAuthenticated: true,
        caseId: 'case-01-917',
        totalPlayers: 4,
        offset: 0,
        limit: 20,
        hasMore: false,
        entries: [
          {
            rank: 1,
            displayName: 'u/SleuthOne',
            totalScore: 1000,
            grade: 'S',
            verdict: 'SOLVED',
            completedAt: '2026-12-05T10:15:00.000Z',
            isCurrentUser: true,
          },
        ],
        currentPlayer: {
          rank: 1,
          displayName: 'u/SleuthOne',
          totalScore: 1000,
          grade: 'S',
          verdict: 'SOLVED',
          completedAt: '2026-12-05T10:15:00.000Z',
          isCurrentUser: true,
        },
      },
    });
    assert.equal(state.leaderboardStatus, 'ready');
    assert.equal(state.finalVerdict?.rank, 1);
    assert.equal(state.finalVerdict?.totalRankedPlayers, 4);

    state = investigationReducer(state, {
      type: 'LEADERBOARD_LOAD_ERROR',
      message: 'Leaderboard unavailable.',
    });
    assert.equal(state.leaderboardStatus, 'error');
    assert.equal(state.leaderboardError, 'Leaderboard unavailable.');
  });
});
