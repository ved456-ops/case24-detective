import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateDetectiveScore } from '../engine/scoring.ts';
import { buildCaseRedisKeys } from '../storage/redisStore.ts';
import { CASE_01_917 } from './case-01-917.ts';

const parseTimeSeconds = (timestamp: string): number => {
  const m = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)/i.exec(timestamp);
  assert.ok(m, `Invalid timeline timestamp: ${timestamp}`);
  let hr = Number.parseInt(m[1] ?? '0', 10) % 12;
  if ((m[4] ?? '').toUpperCase() === 'PM') {
    hr += 12;
  }
  return hr * 3600 + Number.parseInt(m[2] ?? '0', 10) * 60 + Number.parseInt(m[3] ?? '0', 10);
};

void describe('Canonical dossier consistency & exhaustive scoring matrix (THE 9:17 CASE)', () => {
  void it('matches every canonical fact: 6 exhibits, 3 suspects, 9 statements, 18 ordered timeline events, 3 contradictions, 3 hints, culprit & clearances', () => {
    assert.equal(CASE_01_917.metadata.id, 'case-01-917');
    assert.equal(CASE_01_917.metadata.caseNumber, '#01');
    assert.equal(CASE_01_917.metadata.title, 'THE 9:17 CASE');
    assert.equal(CASE_01_917.solution.culpritId, 'suspect-sarah');
    assert.equal(CASE_01_917.solution.reveal.culpritName, 'Sarah Vance');

    // Suspects & 9 statements
    assert.deepEqual(
      CASE_01_917.suspects.map((s) => [s.id, s.name]),
      [
        ['suspect-miller', 'Dr. Arthur Miller'],
        ['suspect-sarah', 'Sarah Vance'],
        ['suspect-james', 'James Mercer'],
      ]
    );
    const allStatementIds = CASE_01_917.suspects.flatMap((s) =>
      s.statements.map((st) => st.id)
    );
    assert.deepEqual(allStatementIds, [
      'miller-s1',
      'miller-s2',
      'miller-s3',
      'sarah-s1',
      'sarah-s2',
      'sarah-s3',
      'james-s1',
      'james-s2',
      'james-s3',
    ]);

    // Innocent clearances cover Arthur Miller and James Mercer
    assert.deepEqual(
      CASE_01_917.solution.reveal.innocenceClearances.map((c) => c.suspectId),
      ['suspect-miller', 'suspect-james']
    );

    // 6 canonical exhibits E1-E6
    assert.deepEqual(
      CASE_01_917.evidence.map((e) => [e.code, e.id]),
      [
        ['E1', 'ev-corridor-log'],
        ['E2', 'ev-door-log'],
        ['E3', 'ev-vault-sop'],
        ['E4', 'ev-forensics'],
        ['E5', 'ev-it-telemetry'],
        ['E6', 'ev-dispatch-audit'],
      ]
    );

    // Key canonical facts appear in the exact canonical exhibits (zero unintroduced reveal facts)
    const findingsByCode = new Map(
      CASE_01_917.evidence.map((e) => [e.code, e.findings.join(' ')])
    );
    assert.ok(findingsByCode.get('E1')?.includes('Card S-204'));
    assert.ok(findingsByCode.get('E2')?.includes('0 openings'));
    assert.ok(findingsByCode.get('E2')?.includes('9:13:10 PM'));
    assert.ok(findingsByCode.get('E3')?.includes('Cryo-Purge Maintenance Mode'));
    assert.ok(findingsByCode.get('E4')?.includes('Amber Cryo-Gel'));
    assert.ok(findingsByCode.get('E4')?.includes('8.0°C ± 0.5°C'));
    assert.ok(findingsByCode.get('E5')?.includes('$140,000'));
    assert.ok(findingsByCode.get('E5')?.includes('Kestrel Acquisition'));
    assert.ok(findingsByCode.get('E5')?.includes('$250,000'));
    assert.ok(findingsByCode.get('E6')?.includes('SHA-256'));
    assert.ok(findingsByCode.get('E6')?.includes('9:15:20 PM – 9:16:35 PM'));

    // Reveal motive matches E5 without introducing conflicting details
    assert.ok(CASE_01_917.solution.reveal.primaryMotive.includes('$140,000'));
    assert.ok(CASE_01_917.solution.reveal.primaryMotive.includes('Kestrel Acquisition'));
    assert.ok(CASE_01_917.solution.reveal.primaryMotive.includes('$250,000'));

    // 3 canonical contradictions strictly targeting Sarah's 3 lies
    assert.deepEqual(
      CASE_01_917.solution.contradictions.map((c) => [
        c.id,
        c.suspectId,
        c.statementId,
        c.evidenceId,
      ]),
      [
        ['c-alibi', 'suspect-sarah', 'sarah-s1', 'ev-door-log'],
        ['c-method', 'suspect-sarah', 'sarah-s2', 'ev-vault-sop'],
        ['c-forensic', 'suspect-sarah', 'sarah-s3', 'ev-forensics'],
      ]
    );

    // 3 canonical progressive hints in exact order 1 -> 2 -> 3
    assert.deepEqual(
      CASE_01_917.solution.hints.map((h) => [h.id, h.order]),
      [
        ['hint-1', 1],
        ['hint-2', 2],
        ['hint-3', 3],
      ]
    );

    // 18 timeline events in strictly non-decreasing chronological order with valid evidence IDs
    assert.equal(CASE_01_917.timeline.length, 18);
    const validEvidenceIds = new Set(CASE_01_917.evidence.map((e) => e.id));
    let prevSec = -1;
    for (const event of CASE_01_917.timeline) {
      const sec = parseTimeSeconds(event.timestamp);
      assert.ok(
        sec >= prevSec,
        `Timeline event ${event.id} (${event.timestamp}) is out of chronological order`
      );
      prevSec = sec;
      if (event.requiredEvidenceId !== null) {
        assert.ok(
          validEvidenceIds.has(event.requiredEvidenceId),
          `Timeline event ${event.id} references unknown evidenceId ${event.requiredEvidenceId}`
        );
      }
    }
  });

  void it('verifies every canonical supporting-evidence pair, hint/wrong-link precision floor, and invalid identifier guards', () => {
    const cleanFullMetrics = {
      inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
      discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
      revealedHintIds: [] as string[],
      wrongLinkAttempts: 0,
    };

    const expectedPairs: [readonly [string, string], number][] = [
      [['ev-forensics', 'ev-door-log'], 250],
      [['ev-door-log', 'ev-forensics'], 250],
      [['ev-forensics', 'ev-vault-sop'], 250],
      [['ev-vault-sop', 'ev-forensics'], 250],
      [['ev-door-log', 'ev-vault-sop'], 125],
      [['ev-forensics', 'ev-corridor-log'], 125],
      [['ev-forensics', 'ev-it-telemetry'], 125],
      [['ev-forensics', 'ev-dispatch-audit'], 125],
      [['ev-door-log', 'ev-corridor-log'], 75],
      [['ev-vault-sop', 'ev-it-telemetry'], 75],
      [['ev-corridor-log', 'ev-it-telemetry'], 0],
      [['ev-it-telemetry', 'ev-dispatch-audit'], 0],
    ];

    for (const [pair, expectedSupportingPts] of expectedPairs) {
      const score = calculateDetectiveScore(
        CASE_01_917,
        { suspectId: 'suspect-sarah', evidenceIds: pair },
        cleanFullMetrics
      );
      assert.equal(
        score.components.supportingEvidence.points,
        expectedSupportingPts,
        `Unexpected supporting evidence points for ${pair.join('+')}`
      );
      assert.equal(score.components.culpritIdentification.points, 500);
    }

    // Precision floor never goes negative even with 3 hints (-45) + 5 wrong links (-50)
    const floored = calculateDetectiveScore(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      {
        ...cleanFullMetrics,
        revealedHintIds: ['hint-1', 'hint-1', 'hint-2', 'hint-3'], // duplicate hint-1 ignored
        wrongLinkAttempts: 5,
      }
    );
    assert.equal(floored.components.thoroughnessAndPrecision.hintsUsed, 3);
    assert.equal(floored.components.thoroughnessAndPrecision.hintPenalty, 45);
    assert.equal(floored.components.thoroughnessAndPrecision.precisionPoints, 0);
    assert.equal(floored.totalScore, 950);
    assert.equal(floored.grade, 'S');

    // Both innocent suspects strictly cap at 250 (Grade C, UNSOLVED)
    for (const innocentId of ['suspect-miller', 'suspect-james']) {
      const wrong = calculateDetectiveScore(
        CASE_01_917,
        { suspectId: innocentId, evidenceIds: ['ev-forensics', 'ev-door-log'] },
        cleanFullMetrics
      );
      assert.equal(wrong.components.culpritIdentification.points, 0);
      assert.equal(wrong.components.supportingEvidence.points, 0);
      assert.equal(wrong.totalScore, 250);
      assert.equal(wrong.grade, 'C');
      assert.equal(wrong.verdict, 'UNSOLVED');
    }

    // Redis key sanitizer blocks path traversal and key-injection user IDs
    for (const badUserId of ['', '   ', '../admin', 't2_user:inject', 'a b']) {
      assert.throws(() => buildCaseRedisKeys('case-01-917', badUserId));
    }
  });
});
