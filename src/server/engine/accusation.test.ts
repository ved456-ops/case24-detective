import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import {
  buildFinalVerdictResult,
  buildPublicCaseReveal,
  validateFinalAccusation,
} from './accusation.ts';
import { createEmptyInvestigationState } from './sanitizer.ts';

const ALL_EVIDENCE = CASE_01_917.evidence.map((e) => e.id);

void describe('Server final accusation validation & canonical Case Reveal builder', () => {
  void it('rejects uninspected supporting evidence with 403 EVIDENCE_NOT_INSPECTED', () => {
    const state = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ['ev-door-log'], // E4 not inspected
    };

    const res = validateFinalAccusation(CASE_01_917, state, {
      suspectId: 'suspect-sarah',
      evidenceIds: ['ev-door-log', 'ev-forensics'],
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.httpStatus, 403);
      assert.equal(res.code, 'EVIDENCE_NOT_INSPECTED');
    }
  });

  void it('rejects locked cases, unknown suspects, unknown evidence, and duplicate/invalid evidence counts', () => {
    const fullState = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ALL_EVIDENCE,
    };

    const locked = validateFinalAccusation(
      CASE_01_917,
      { ...fullState, isLocked: true },
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] }
    );
    assert.equal(locked.ok, false);
    if (!locked.ok) {
      assert.equal(locked.httpStatus, 409);
      assert.equal(locked.code, 'CASE_LOCKED');
    }

    const badSuspect = validateFinalAccusation(CASE_01_917, fullState, {
      suspectId: 'suspect-nobody',
      evidenceIds: ['ev-forensics', 'ev-door-log'],
    });
    assert.equal(badSuspect.ok, false);
    if (!badSuspect.ok) {
      assert.equal(badSuspect.httpStatus, 404);
      assert.equal(badSuspect.code, 'UNKNOWN_SUSPECT');
    }

    const badEvidence = validateFinalAccusation(CASE_01_917, fullState, {
      suspectId: 'suspect-sarah',
      evidenceIds: ['ev-forensics', 'ev-fake'],
    });
    assert.equal(badEvidence.ok, false);
    if (!badEvidence.ok) {
      assert.equal(badEvidence.httpStatus, 404);
      assert.equal(badEvidence.code, 'UNKNOWN_EVIDENCE');
    }

    const dupEvidence = validateFinalAccusation(CASE_01_917, fullState, {
      suspectId: 'suspect-sarah',
      evidenceIds: ['ev-forensics', 'ev-forensics'],
    });
    assert.equal(dupEvidence.ok, false);
    if (!dupEvidence.ok) {
      assert.equal(dupEvidence.httpStatus, 400);
      assert.equal(dupEvidence.code, 'INVALID_PAYLOAD');
    }
  });

  void it('strips forged client score/culprit properties and computes authoritative score & complete reveal', () => {
    const state = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ['ev-corridor-log', 'ev-dispatch-audit'],
      discoveredContradictionIds: ['c-alibi'],
      revealedHintIds: ['hint-1'],
      wrongLinkAttempts: 2,
    };

    // Attempt to spoof score, grade, culprit, and metrics in raw payload
    const validation = validateFinalAccusation(CASE_01_917, state, {
      suspectId: 'suspect-miller',
      evidenceIds: ['ev-corridor-log', 'ev-dispatch-audit'],
      score: 1000,
      totalScore: 1000,
      grade: 'S',
      verdict: 'SOLVED',
      culpritId: 'suspect-miller',
      inspectedEvidenceIds: ALL_EVIDENCE,
      discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
    });

    assert.equal(validation.ok, true);
    if (!validation.ok) {
      return;
    }

    // Only suspectId & evidenceIds survive validation
    assert.deepEqual(Object.keys(validation.submission).sort(), [
      'evidenceIds',
      'suspectId',
    ]);

    const verdict = buildFinalVerdictResult(
      CASE_01_917,
      validation.submission,
      {
        inspectedEvidenceIds: state.inspectedEvidenceIds,
        discoveredContradictionIds: state.discoveredContradictionIds,
        revealedHintIds: state.revealedHintIds,
        wrongLinkAttempts: state.wrongLinkAttempts,
      },
      '2026-12-05T10:00:00.000Z'
    );

    // Wrong suspect: 0 culprit + 0 evidence + 50 (1 contradiction) + 17 (2/6 coverage) + 15 (50 - 15 hint - 20 wrong links) = 82, Grade C
    assert.equal(verdict.isCorrect, false);
    assert.equal(verdict.score.verdict, 'UNSOLVED');
    assert.equal(verdict.score.grade, 'C');
    assert.equal(verdict.score.totalScore, 82);
    assert.equal(verdict.reveal.actualSuspectId, 'suspect-sarah');
    assert.equal(verdict.reveal.culpritName, 'Sarah Vance');
    assert.ok(verdict.reveal.primaryMotive.includes('$140,000'));
    assert.ok(verdict.reveal.primaryMotive.includes('Kestrel Acquisition'));
    assert.equal(verdict.reveal.completeTimeline.length, 18);
    assert.equal(verdict.reveal.contradictionExposures.length, 3);
    assert.equal(verdict.reveal.contradictionExposures[0]?.discoveredByPlayer, true);
    assert.equal(verdict.reveal.contradictionExposures[1]?.discoveredByPlayer, false);
    assert.equal(verdict.reveal.innocenceClearances.length, 2);
  });

  void it('builds canonical Case Reveal with full clearances and contradiction exposures', () => {
    const reveal = buildPublicCaseReveal(CASE_01_917, [
      'c-alibi',
      'c-method',
      'c-forensic',
    ]);
    assert.equal(reveal.actualSuspectId, 'suspect-sarah');
    assert.equal(reveal.crimeReconstruction.length, 6);
    assert.equal(
      reveal.contradictionExposures.every((c) => c.discoveredByPlayer),
      true
    );
    assert.deepEqual(
      reveal.innocenceClearances.map((c) => c.suspectId),
      ['suspect-miller', 'suspect-james']
    );
    assert.deepEqual(reveal.innocenceClearances[0]?.clearingEvidenceCodes, [
      'E5',
      'E1',
      'E2',
    ]);
    assert.deepEqual(reveal.innocenceClearances[1]?.clearingEvidenceCodes, [
      'E6',
      'E1',
      'E2',
    ]);
  });
});
