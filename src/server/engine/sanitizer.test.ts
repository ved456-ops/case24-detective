import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import { getCaseById } from '../cases/registry.ts';
import {
  createEmptyInvestigationState,
  getTimelineEventsUnlockedByEvidence,
  sanitizeCaseForPlayer,
} from './sanitizer.ts';

void describe('Case registry, data separation & evidence sanitisation', () => {
  void it('resolves canonical case-01-917 and rejects unknown case IDs', () => {
    const found = getCaseById('case-01-917');
    assert.ok(found !== null);
    assert.equal(found.metadata.title, 'THE 9:17 CASE');
    assert.equal(found.suspects.length, 3);
    assert.equal(found.evidence.length, 6);
    assert.equal(found.solution.contradictions.length, 3);

    assert.equal(getCaseById('case-99-fake'), null);
    assert.equal(getCaseById('   '), null);
  });

  void it('strips all PrivateCaseSolution fields and hidden forensic findings for fresh/guest players', () => {
    const sanitized = sanitizeCaseForPlayer(CASE_01_917, null);
    const serialized = JSON.stringify(sanitized);

    // Must never contain solution structure or secret keys
    assert.equal('solution' in sanitized, false);
    assert.equal(serialized.includes('culpritId'), false);
    assert.equal(serialized.includes('supportingEvidenceRules'), false);
    assert.equal(serialized.includes('scoringRules'), false);
    assert.equal(serialized.includes('Kestrel Acquisition'), false);
    assert.equal(serialized.includes('$140,000'), false);
    assert.equal(serialized.includes('$250,000'), false);
    assert.equal(serialized.includes('Amber Cryo-Gel'), false);
    assert.equal(serialized.includes('Cryo-Purge Maintenance Mode'), false);
    assert.equal(serialized.includes('hint-1'), false);

    // All 6 evidence items must be uninspected catalog summaries only (no findings or factTags)
    assert.equal(sanitized.evidence.length, 6);
    for (const item of sanitized.evidence) {
      assert.equal(item.inspected, false);
      assert.equal('findings' in item, false);
      assert.equal('factTags' in item, false);
    }

    // All suspect statements must show contradicted=false and null confrontationResponse
    for (const suspect of sanitized.suspects) {
      assert.equal(suspect.statements.length, 3);
      for (const stmt of suspect.statements) {
        assert.equal(stmt.contradicted, false);
        assert.equal(stmt.confrontationResponse, null);
      }
    }

    // Only baseline timeline events (6 baseline events: 8:45, 8:52, 8:55, 9:00, 9:17:04, 9:18:20)
    assert.equal(sanitized.timeline.length, 6);
    assert.deepEqual(sanitized.discoveredContradictions, []);
  });

  void it('reveals forensic findings and linked timeline events strictly for legitimately inspected evidence', () => {
    const state = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ['ev-door-log', 'ev-it-telemetry'],
      inspectedEvidenceTimestamps: {
        'ev-door-log': '2026-12-04T10:00:00.000Z',
        'ev-it-telemetry': '2026-12-04T10:01:00.000Z',
      },
    };

    const sanitized = sanitizeCaseForPlayer(CASE_01_917, state);
    const e2 = sanitized.evidence.find((e) => e.id === 'ev-door-log');
    const e4 = sanitized.evidence.find((e) => e.id === 'ev-forensics');
    const e5 = sanitized.evidence.find((e) => e.id === 'ev-it-telemetry');

    assert.ok(e2 && e2.inspected);
    assert.ok(e2.findings.some((f) => f.includes('9:13:10 PM')));
    assert.equal(e2.inspectedAt, '2026-12-04T10:00:00.000Z');

    assert.ok(e5 && e5.inspected);
    assert.ok(e5.findings.some((f) => f.includes('$140,000')));
    assert.ok(e5.findings.some((f) => f.includes('Kestrel Acquisition')));

    // Uninspected E4 must still remain completely hidden
    assert.ok(e4 && !e4.inspected);
    assert.equal('findings' in e4, false);
    assert.equal(JSON.stringify(sanitized).includes('Amber Cryo-Gel'), false);

    // Timeline should include baseline (6) + E2 (2) + E5 (2) = 10 events
    assert.equal(sanitized.timeline.length, 10);
    assert.equal(
      getTimelineEventsUnlockedByEvidence(CASE_01_917, 'ev-unknown').length,
      0
    );
  });

  void it('reveals confrontation dialogue ONLY for discovered contradictions', () => {
    const state = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ['ev-door-log'],
      inspectedEvidenceTimestamps: {
        'ev-door-log': '2026-12-04T10:00:00.000Z',
      },
      discoveredContradictionIds: ['c-alibi'],
      discoveredContradictionTimestamps: {
        'c-alibi': '2026-12-04T10:02:00.000Z',
      },
    };

    const sanitized = sanitizeCaseForPlayer(CASE_01_917, state);
    const sarah = sanitized.suspects.find((s) => s.id === 'suspect-sarah');
    assert.ok(sarah);

    const s1 = sarah.statements.find((s) => s.id === 'sarah-s1');
    const s2 = sarah.statements.find((s) => s.id === 'sarah-s2');
    const s3 = sarah.statements.find((s) => s.id === 'sarah-s3');

    assert.equal(s1?.contradicted, true);
    assert.ok(s1?.confrontationResponse?.includes('HVAC pressure shift'));

    assert.equal(s2?.contradicted, false);
    assert.equal(s2?.confrontationResponse, null);

    assert.equal(s3?.contradicted, false);
    assert.equal(s3?.confrontationResponse, null);

    // Discovered contradiction links include ONLY c-alibi (never undiscovered pairs)
    assert.equal(sanitized.discoveredContradictions.length, 1);
    assert.equal(sanitized.discoveredContradictions[0]?.id, 'c-alibi');
    assert.equal(sanitized.discoveredContradictions[0]?.statementId, 'sarah-s1');
    assert.equal(sanitized.discoveredContradictions[0]?.evidenceId, 'ev-door-log');
    assert.equal(
      sanitized.discoveredContradictions[0]?.discoveredAt,
      '2026-12-04T10:02:00.000Z'
    );
  });
});
