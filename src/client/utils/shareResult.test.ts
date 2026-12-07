import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CASE_01_917 } from '../../server/cases/case-01-917.ts';
import { buildFinalVerdictResult } from '../../server/engine/accusation.ts';
import {
  buildShareableResultFromVerdict,
  buildShareableResultText,
  shareDetectiveResult,
} from './shareResult.ts';

void describe('Spoiler-free detective results sharing & fallback chain', () => {
  void it('formats verified share text accurately with or without rank and never leaks spoilers or culprit', () => {
    const solvedVerdict = buildFinalVerdictResult(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      {
        inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
        discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
        revealedHintIds: [],
        wrongLinkAttempts: 0,
      },
      '2026-12-05T10:00:00.000Z'
    );

    const withoutRank = buildShareableResultFromVerdict(
      CASE_01_917.metadata.title,
      solvedVerdict,
      null
    );
    assert.equal(
      withoutRank,
      [
        'CASE 24 — THE 9:17 CASE',
        '',
        'Detective Score: 1000/1000',
        'Grade: S',
        'Case Status: SOLVED',
        '',
        'Can you solve the mystery?',
      ].join('\n')
    );
    assert.equal(withoutRank.includes('Detective Rank'), false);

    const withRank = buildShareableResultFromVerdict(
      CASE_01_917.metadata.title,
      solvedVerdict,
      2,
      14
    );
    assert.ok(withRank.includes('Detective Rank: #2 of 14'));

    const unsolvedVerdict = buildFinalVerdictResult(
      CASE_01_917,
      { suspectId: 'suspect-miller', evidenceIds: ['ev-corridor-log', 'ev-dispatch-audit'] },
      {
        inspectedEvidenceIds: ['ev-corridor-log', 'ev-dispatch-audit'],
        discoveredContradictionIds: [],
        revealedHintIds: [],
        wrongLinkAttempts: 0,
      },
      '2026-12-05T10:01:00.000Z'
    );
    const unsolvedText = buildShareableResultFromVerdict(
      CASE_01_917.metadata.title,
      unsolvedVerdict,
      null
    );
    assert.ok(unsolvedText.includes('Grade: C'));
    assert.ok(unsolvedText.includes('Case Status: UNSOLVED'));

    // Strictly zero spoilers in any share text
    for (const share of [withoutRank, withRank, unsolvedText]) {
      for (const secret of [
        'Sarah Vance',
        'Dr. Arthur Miller',
        'James Mercer',
        'Kestrel Acquisition',
        'Amber Cryo-Gel',
        'Cryo-Purge',
        '$140,000',
        'ev-forensics',
        'E4',
      ]) {
        assert.equal(
          share.includes(secret),
          false,
          `Share text must not expose "${secret}"`
        );
      }
    }

    // Invalid/negative rank must never fabricate a rank line
    const badRankText = buildShareableResultText({
      caseTitle: 'THE 9:17 CASE',
      totalScore: 875,
      maxPossibleScore: 1000,
      grade: 'A',
      verdict: 'SOLVED',
      rank: 0,
    });
    assert.equal(badRankText.includes('Detective Rank'), false);
  });

  void it('prefers Devvit native share, falls back to Web Share -> Clipboard -> Legacy Copy, and handles cancellation/failure', async () => {
    const sample = 'CASE 24 — THE 9:17 CASE\n\nDetective Score: 875/1000';

    // 1. Devvit native share succeeds first
    let devvitReceived = '';
    const devvitRes = await shareDetectiveResult(sample, {
      devvitShare: async ({ text }) => {
        devvitReceived = text;
      },
      clipboardWrite: async () => {
        throw new Error('should not be called');
      },
    });
    assert.equal(devvitRes.ok, true);
    assert.equal(devvitRes.method, 'devvit');
    assert.equal(devvitReceived, sample);

    // 2. When Devvit native share is unavailable/throws, falls back to Web Share
    const webShareRes = await shareDetectiveResult(sample, {
      devvitShare: async () => {
        throw new Error('No postId');
      },
      webShare: async () => {},
    });
    assert.equal(webShareRes.ok, true);
    assert.equal(webShareRes.method, 'web-share');

    // 3. User cancelling Web Share (AbortError) stops cleanly without spamming clipboard
    let clipboardCalledOnCancel = false;
    const cancelRes = await shareDetectiveResult(sample, {
      webShare: async () => {
        const err = new Error('User cancelled');
        err.name = 'AbortError';
        throw err;
      },
      clipboardWrite: async () => {
        clipboardCalledOnCancel = true;
      },
    });
    assert.equal(cancelRes.ok, false);
    if (!cancelRes.ok) {
      assert.equal(cancelRes.cancelled, true);
    }
    assert.equal(clipboardCalledOnCancel, false);

    // 4. When native & Web Share fail, falls back cleanly to Clipboard API
    let copiedText = '';
    const clipboardRes = await shareDetectiveResult(sample, {
      webShare: async () => {
        throw new Error('NotAllowedError');
      },
      clipboardWrite: async (text) => {
        copiedText = text;
      },
    });
    assert.equal(clipboardRes.ok, true);
    assert.equal(clipboardRes.method, 'clipboard');
    assert.equal(copiedText, sample);

    // 5. preferCopyOnly skips Devvit/Web Share and goes straight to clipboard
    let devvitCalledWhenCopyOnly = false;
    const copyOnlyRes = await shareDetectiveResult(sample, {
      preferCopyOnly: true,
      devvitShare: async () => {
        devvitCalledWhenCopyOnly = true;
      },
      clipboardWrite: async () => {},
    });
    assert.equal(copyOnlyRes.ok, true);
    assert.equal(copyOnlyRes.method, 'clipboard');
    assert.equal(devvitCalledWhenCopyOnly, false);

    // 6. Legacy copy fallback works when async clipboard fails
    const legacyRes = await shareDetectiveResult(sample, {
      preferCopyOnly: true,
      clipboardWrite: async () => {
        throw new Error('Clipboard permission denied');
      },
      legacyCopy: () => true,
    });
    assert.equal(legacyRes.ok, true);
    assert.equal(legacyRes.method, 'clipboard');

    // 7. Complete failure surfaces clear actionable error
    const failRes = await shareDetectiveResult(sample, {
      preferCopyOnly: true,
      clipboardWrite: async () => {
        throw new Error('Denied');
      },
      legacyCopy: () => false,
    });
    assert.equal(failRes.ok, false);
    if (!failRes.ok) {
      assert.equal(failRes.cancelled, false);
      assert.equal(failRes.method, 'none');
    }
  });
});
