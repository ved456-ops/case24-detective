import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import { evaluateContradictionPair } from './contradictions.ts';
import { createEmptyInvestigationState } from './sanitizer.ts';

const stateWithAllEvidence = () => ({
  ...createEmptyInvestigationState('case-01-917'),
  inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
});

void describe('Contradiction validation engine', () => {
  void it('validates all three canonical contradiction pairs accurately', () => {
    const state = stateWithAllEvidence();

    const pairs: Array<[string, string, string]> = [
      ['sarah-s1', 'ev-door-log', 'c-alibi'],
      ['sarah-s2', 'ev-vault-sop', 'c-method'],
      ['sarah-s3', 'ev-forensics', 'c-forensic'],
    ];

    for (const [statementId, evidenceId, expectedId] of pairs) {
      const result = evaluateContradictionPair(CASE_01_917, state, {
        statementId,
        evidenceId,
      });
      assert.equal(result.ok, true);
      if (result.ok) {
        assert.equal(result.matched, true);
        assert.equal(result.alreadyDiscovered, false);
        assert.equal(result.contradictionId, expectedId);
        assert.ok(result.deductionSummary && result.deductionSummary.length > 0);
        assert.ok(
          result.confrontationResponse && result.confrontationResponse.length > 0
        );
      }
    }
  });

  void it('rejects invalid pairs without revealing the culprit or solution', () => {
    const state = stateWithAllEvidence();

    const wrongPairs: Array<[string, string]> = [
      ['miller-s1', 'ev-corridor-log'],
      ['james-s1', 'ev-dispatch-audit'],
      ['sarah-s1', 'ev-forensics'], // swapped Sarah pair
      ['sarah-s2', 'ev-door-log'],
    ];

    for (const [statementId, evidenceId] of wrongPairs) {
      const result = evaluateContradictionPair(CASE_01_917, state, {
        statementId,
        evidenceId,
      });
      assert.equal(result.ok, true);
      if (result.ok) {
        assert.equal(result.matched, false);
        assert.equal(result.contradictionId, null);
        assert.equal(result.confrontationResponse, null);
        assert.equal(result.feedback.toLowerCase().includes('sarah'), false);
        assert.equal(result.feedback.includes('ev-'), false);
      }
    }
  });

  void it('flags duplicate contradiction submissions without duplicating discovery', () => {
    const state = {
      ...stateWithAllEvidence(),
      discoveredContradictionIds: ['c-alibi'],
    };

    const result = evaluateContradictionPair(CASE_01_917, state, {
      statementId: 'sarah-s1',
      evidenceId: 'ev-door-log',
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.matched, true);
      assert.equal(result.alreadyDiscovered, true);
      assert.equal(result.contradictionId, 'c-alibi');
    }
  });

  void it('enforces evidence inspection access control (403 EVIDENCE_NOT_INSPECTED)', () => {
    const emptyState = createEmptyInvestigationState('case-01-917');
    const result = evaluateContradictionPair(CASE_01_917, emptyState, {
      statementId: 'sarah-s1',
      evidenceId: 'ev-door-log',
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, 'EVIDENCE_NOT_INSPECTED');
      assert.equal(result.httpStatus, 403);
    }
  });

  void it('rejects unknown statement IDs, unknown evidence IDs, malformed payloads, and locked cases', () => {
    const state = stateWithAllEvidence();

    const badStatement = evaluateContradictionPair(CASE_01_917, state, {
      statementId: 'ghost-s9',
      evidenceId: 'ev-door-log',
    });
    assert.equal(badStatement.ok, false);
    if (!badStatement.ok) {
      assert.equal(badStatement.code, 'UNKNOWN_STATEMENT');
      assert.equal(badStatement.httpStatus, 404);
    }

    const badEvidence = evaluateContradictionPair(CASE_01_917, state, {
      statementId: 'sarah-s1',
      evidenceId: 'ev-fabricated',
    });
    assert.equal(badEvidence.ok, false);
    if (!badEvidence.ok) {
      assert.equal(badEvidence.code, 'UNKNOWN_EVIDENCE');
      assert.equal(badEvidence.httpStatus, 404);
    }

    const malformedCases: unknown[] = [
      null,
      'string',
      {},
      { statementId: '', evidenceId: 'ev-door-log' },
      { statementId: 123, evidenceId: 'ev-door-log' },
    ];
    for (const payload of malformedCases) {
      const res = evaluateContradictionPair(CASE_01_917, state, payload);
      assert.equal(res.ok, false);
      if (!res.ok) {
        assert.equal(res.code, 'INVALID_PAYLOAD');
        assert.equal(res.httpStatus, 400);
      }
    }

    const lockedResult = evaluateContradictionPair(
      CASE_01_917,
      { ...state, isLocked: true },
      { statementId: 'sarah-s1', evidenceId: 'ev-door-log' }
    );
    assert.equal(lockedResult.ok, false);
    if (!lockedResult.ok) {
      assert.equal(lockedResult.code, 'CASE_LOCKED');
      assert.equal(lockedResult.httpStatus, 409);
    }
  });
});
