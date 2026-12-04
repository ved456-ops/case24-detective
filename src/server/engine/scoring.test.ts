import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import {
  calculateDetectiveScore,
  computeDetectiveGrade,
  validateAccusationSubmission,
} from './scoring.ts';

const ALL_EVIDENCE = CASE_01_917.evidence.map((e) => e.id);
const ALL_CONTRADICTIONS = ['c-alibi', 'c-method', 'c-forensic'];

void describe('Server-authoritative 1,000-point scoring engine', () => {
  void it('awards perfect 1,000 (Grade S, SOLVED) for Sarah + E4+E2 or E4+E3 with complete clean investigation', () => {
    const fullPairs: Array<readonly [string, string]> = [
      ['ev-forensics', 'ev-door-log'],
      ['ev-forensics', 'ev-vault-sop'],
      ['ev-door-log', 'ev-forensics'],
      ['ev-vault-sop', 'ev-forensics'],
    ];

    for (const evidenceIds of fullPairs) {
      const score = calculateDetectiveScore(
        CASE_01_917,
        { suspectId: 'suspect-sarah', evidenceIds },
        {
          inspectedEvidenceIds: ALL_EVIDENCE,
          discoveredContradictionIds: ALL_CONTRADICTIONS,
          revealedHintIds: [],
          wrongLinkAttempts: 0,
        }
      );

      assert.equal(score.totalScore, 1000);
      assert.equal(score.grade, 'S');
      assert.equal(score.verdict, 'SOLVED');
      assert.equal(score.components.culpritIdentification.points, 500);
      assert.equal(score.components.supportingEvidence.points, 250);
      assert.equal(score.components.supportingEvidence.tier, 'FULL_PROOF');
      assert.equal(score.components.contradictionsExposed.points, 150);
      assert.equal(score.components.thoroughnessAndPrecision.points, 100);
    }
  });

  void it('caps E2+E3 (without E4) at partial supporting credit (125/250 -> max 875 Grade A)', () => {
    const score = calculateDetectiveScore(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-door-log', 'ev-vault-sop'] },
      {
        inspectedEvidenceIds: ALL_EVIDENCE,
        discoveredContradictionIds: ALL_CONTRADICTIONS,
        revealedHintIds: [],
        wrongLinkAttempts: 0,
      }
    );

    assert.equal(score.components.supportingEvidence.points, 125);
    assert.equal(
      score.components.supportingEvidence.tier,
      'CIRCUMSTANTIAL_PARTIAL'
    );
    assert.equal(score.totalScore, 875);
    assert.equal(score.grade, 'A');
    assert.equal(score.verdict, 'SOLVED');
  });

  void it('awards partial (125), weak circumstantial (75), and zero (0) for lower supporting evidence pairings', () => {
    const metrics = {
      inspectedEvidenceIds: ALL_EVIDENCE,
      discoveredContradictionIds: ALL_CONTRADICTIONS,
      revealedHintIds: [],
      wrongLinkAttempts: 0,
    };

    // E4 + context/motive file E5 -> 125/250 (max 875, Grade A)
    const physicalPartial = calculateDetectiveScore(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-it-telemetry'] },
      metrics
    );
    assert.equal(physicalPartial.components.supportingEvidence.points, 125);
    assert.equal(
      physicalPartial.components.supportingEvidence.tier,
      'PHYSICAL_PARTIAL'
    );
    assert.equal(physicalPartial.totalScore, 875);

    // Single E2 + context E1 -> 75/250 (max 825, Grade A)
    const weak = calculateDetectiveScore(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-door-log', 'ev-corridor-log'] },
      metrics
    );
    assert.equal(weak.components.supportingEvidence.points, 75);
    assert.equal(weak.components.supportingEvidence.tier, 'WEAK_CIRCUMSTANTIAL');
    assert.equal(weak.totalScore, 825);

    // Context-only E5 + E6 -> 0/250
    const none = calculateDetectiveScore(
      CASE_01_917,
      {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-it-telemetry', 'ev-dispatch-audit'],
      },
      metrics
    );
    assert.equal(none.components.supportingEvidence.points, 0);
    assert.equal(none.components.supportingEvidence.tier, 'NONE');
    assert.equal(none.totalScore, 750);
    assert.equal(none.grade, 'A');
  });

  void it('scores incorrect accusations strictly at 0 culprit + 0 evidence (max 250, always Grade C, UNSOLVED)', () => {
    const wrongMiller = calculateDetectiveScore(
      CASE_01_917,
      {
        suspectId: 'suspect-miller',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      },
      {
        inspectedEvidenceIds: ALL_EVIDENCE,
        discoveredContradictionIds: ALL_CONTRADICTIONS,
        revealedHintIds: [],
        wrongLinkAttempts: 0,
      }
    );

    assert.equal(wrongMiller.verdict, 'UNSOLVED');
    assert.equal(wrongMiller.grade, 'C');
    assert.equal(wrongMiller.components.culpritIdentification.points, 0);
    assert.equal(wrongMiller.components.supportingEvidence.points, 0);
    assert.equal(wrongMiller.components.supportingEvidence.tier, 'INVALID_CULPRIT');
    assert.equal(wrongMiller.components.contradictionsExposed.points, 150);
    assert.equal(wrongMiller.components.thoroughnessAndPrecision.points, 100);
    assert.equal(wrongMiller.totalScore, 250);

    // Minimum possible score = 0 (wrong suspect, 0 evidence inspected, 0 contradictions, heavy penalties)
    const minimum = calculateDetectiveScore(
      CASE_01_917,
      {
        suspectId: 'suspect-james',
        evidenceIds: ['ev-corridor-log', 'ev-dispatch-audit'],
      },
      {
        inspectedEvidenceIds: [],
        discoveredContradictionIds: [],
        revealedHintIds: ['hint-1', 'hint-2', 'hint-3'],
        wrongLinkAttempts: 5,
      }
    );
    assert.equal(minimum.totalScore, 0);
    assert.equal(minimum.grade, 'C');
    assert.equal(minimum.verdict, 'UNSOLVED');
  });

  void it('prevents blind guesses from inflating past Grade C (max 550)', () => {
    const blindGuess = calculateDetectiveScore(
      CASE_01_917,
      {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-corridor-log', 'ev-it-telemetry'],
      },
      {
        inspectedEvidenceIds: [],
        discoveredContradictionIds: [],
        revealedHintIds: [],
        wrongLinkAttempts: 0,
      }
    );

    assert.equal(blindGuess.totalScore, 550);
    assert.equal(blindGuess.grade, 'C');
    assert.equal(blindGuess.verdict, 'SOLVED');
  });

  void it('deduplicates repeated contradictions, inspected evidence, and hints while applying penalties cleanly', () => {
    const score = calculateDetectiveScore(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      {
        inspectedEvidenceIds: [
          'ev-forensics',
          'ev-forensics',
          'ev-door-log',
          'ev-door-log',
          'ev-vault-sop',
        ], // 3 unique out of 6 => 25 coverage pts
        discoveredContradictionIds: ['c-alibi', 'c-alibi', 'c-alibi', 'c-method'], // 2 unique => 100 pts
        revealedHintIds: ['hint-1', 'hint-1', 'hint-2'], // 2 unique => -30 pts
        wrongLinkAttempts: 1, // -10 pts => precision = 50 - 30 - 10 = 10 pts
      }
    );

    assert.equal(score.components.contradictionsExposed.discoveredCount, 2);
    assert.equal(score.components.contradictionsExposed.points, 100);
    assert.equal(
      score.components.thoroughnessAndPrecision.evidenceCoveragePoints,
      25
    );
    assert.equal(score.components.thoroughnessAndPrecision.hintsUsed, 2);
    assert.equal(score.components.thoroughnessAndPrecision.hintPenalty, 30);
    assert.equal(score.components.thoroughnessAndPrecision.wrongLinkPenalty, 10);
    assert.equal(score.components.thoroughnessAndPrecision.precisionPoints, 10);
    assert.equal(score.totalScore, 500 + 250 + 100 + 25 + 10); // 885 -> Grade A
    assert.equal(score.grade, 'A');
  });

  void it('evaluates exact grade boundaries consistently (S >= 900, A >= 750, B >= 600, C < 600)', () => {
    const thresholds = CASE_01_917.solution.scoringRules.gradeThresholds;
    assert.equal(computeDetectiveGrade(1000, thresholds), 'S');
    assert.equal(computeDetectiveGrade(900, thresholds), 'S');
    assert.equal(computeDetectiveGrade(899, thresholds), 'A');
    assert.equal(computeDetectiveGrade(750, thresholds), 'A');
    assert.equal(computeDetectiveGrade(749, thresholds), 'B');
    assert.equal(computeDetectiveGrade(600, thresholds), 'B');
    assert.equal(computeDetectiveGrade(599, thresholds), 'C');
    assert.equal(computeDetectiveGrade(0, thresholds), 'C');
  });

  void it('validates accusation submissions and rejects duplicate/invalid evidence or suspect IDs', () => {
    assert.equal(
      validateAccusationSubmission(CASE_01_917, {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }).ok,
      true
    );

    // Reject duplicate evidence IDs
    assert.equal(
      validateAccusationSubmission(CASE_01_917, {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-forensics'],
      }).ok,
      false
    );

    // Reject wrong suspect ID
    assert.equal(
      validateAccusationSubmission(CASE_01_917, {
        suspectId: 'suspect-ghost',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }).ok,
      false
    );

    // Reject wrong evidence count
    assert.equal(
      validateAccusationSubmission(CASE_01_917, {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics'],
      }).ok,
      false
    );
  });
});
