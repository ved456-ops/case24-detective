import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Hono } from 'hono';
import type { ApiErrorResponse } from '../../shared/types/health.ts';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  HintsStatusResponse,
  InspectEvidenceResponse,
  LeaderboardResponse,
  ProgressResponse,
  RequestHintResponse,
  SubmitAccusationResponse,
} from '../../shared/types/session.ts';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import { InMemoryDevvitRedisMock } from '../storage/mockRedis.ts';
import { createInvestigationStore } from '../storage/redisStore.ts';
import { createCaseRouter } from './caseRoutes.ts';
import { attachErrorHandlers } from './healthRouter.ts';

const buildCaseTestApp = (
  userId?: string,
  mockRedis: InMemoryDevvitRedisMock = new InMemoryDevvitRedisMock(),
  options?: {
    username?: string | undefined;
    now?: (() => string) | undefined;
  }
) => {
  const store = createInvestigationStore(mockRedis);
  const app = new Hono();
  app.route(
    '/api/case',
    createCaseRouter({
      getContext: () => ({
        userId,
        postId: 't3_case917',
        subredditName: 'case24_test',
      }),
      ...(options && 'username' in options
        ? { getCurrentUsername: async () => options.username }
        : {}),
      store,
      now: options?.now ?? (() => '2026-12-04T12:00:00.000Z'),
    })
  );
  return { app: attachErrorHandlers(app), mockRedis, store };
};

void describe('Phase 3 Hono case API routes (/api/case/*)', () => {
  void it('serves sanitized guest preview on GET /api/case/current & /progress and blocks guest writes with 401', async () => {
    const { app } = buildCaseTestApp(undefined);

    const currentRes = await app.request('/api/case/current');
    assert.equal(currentRes.status, 200);
    const currentBody = (await currentRes.json()) as CurrentCaseResponse;
    assert.equal(currentBody.isAuthenticated, false);
    assert.equal(currentBody.progress, null);
    assert.equal(currentBody.caseData.metadata.id, 'case-01-917');
    assert.equal(
      currentBody.caseData.evidence.every((item) => !item.inspected),
      true
    );
    assert.equal(JSON.stringify(currentBody).includes('Kestrel Acquisition'), false);

    const progressRes = await app.request('/api/case/progress');
    assert.equal(progressRes.status, 200);
    const progressBody = (await progressRes.json()) as ProgressResponse;
    assert.equal(progressBody.isAuthenticated, false);
    assert.equal(progressBody.progress, null);

    const inspectRes = await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-door-log' }),
    });
    assert.equal(inspectRes.status, 401);

    const contradictRes = await app.request('/api/case/contradict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statementId: 'sarah-s1',
        evidenceId: 'ev-door-log',
      }),
    });
    assert.equal(contradictRes.status, 401);
  });

  void it('supports full authenticated flow: inspect -> unlock timeline -> reject uninspected -> link contradiction -> persist progress', async () => {
    const { app } = buildCaseTestApp('t2_detective_ved');

    // 1. Cannot contradict before inspecting evidence (403)
    const preInspectContra = await app.request('/api/case/contradict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statementId: 'sarah-s1',
        evidenceId: 'ev-door-log',
      }),
    });
    assert.equal(preInspectContra.status, 403);
    const preInspectErr = (await preInspectContra.json()) as ApiErrorResponse;
    assert.equal(preInspectErr.code, 'EVIDENCE_NOT_INSPECTED');

    // 2. Inspect E2 (ev-door-log)
    const inspectRes = await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-door-log' }),
    });
    assert.equal(inspectRes.status, 200);
    const inspectBody = (await inspectRes.json()) as InspectEvidenceResponse;
    assert.equal(inspectBody.alreadyInspected, false);
    assert.equal(inspectBody.evidence.inspected, true);
    assert.equal(inspectBody.unlockedTimelineEvents.length, 2);
    assert.equal(inspectBody.progress.evidence.inspectedCount, 1);

    // Repeat inspection is idempotent
    const repeatInspect = await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-door-log' }),
    });
    assert.equal(repeatInspect.status, 200);
    const repeatBody = (await repeatInspect.json()) as InspectEvidenceResponse;
    assert.equal(repeatBody.alreadyInspected, true);
    assert.equal(repeatBody.progress.evidence.inspectedCount, 1);

    // 3. Submit wrong contradiction pair -> 200 matched=false, increments wrongAttempts
    const mismatchRes = await app.request('/api/case/contradict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statementId: 'miller-s1',
        evidenceId: 'ev-door-log',
      }),
    });
    assert.equal(mismatchRes.status, 200);
    const mismatchBody =
      (await mismatchRes.json()) as ContradictionEvaluationResponse;
    assert.equal(mismatchBody.matched, false);
    assert.equal(mismatchBody.contradictionId, null);
    assert.equal(mismatchBody.progress.contradictions.wrongAttempts, 1);

    // 4. Submit canonical contradiction sarah-s1 <-> ev-door-log
    const matchRes = await app.request('/api/case/contradict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statementId: 'sarah-s1',
        evidenceId: 'ev-door-log',
      }),
    });
    assert.equal(matchRes.status, 200);
    const matchBody =
      (await matchRes.json()) as ContradictionEvaluationResponse;
    assert.equal(matchBody.matched, true);
    assert.equal(matchBody.alreadyDiscovered, false);
    assert.equal(matchBody.contradictionId, 'c-alibi');
    assert.ok(matchBody.confrontationResponse?.includes('HVAC'));
    assert.equal(matchBody.progress.contradictions.discoveredCount, 1);

    // Duplicate match does not double-count
    const dupMatchRes = await app.request('/api/case/contradict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statementId: 'sarah-s1',
        evidenceId: 'ev-door-log',
      }),
    });
    assert.equal(dupMatchRes.status, 200);
    const dupMatchBody =
      (await dupMatchRes.json()) as ContradictionEvaluationResponse;
    assert.equal(dupMatchBody.matched, true);
    assert.equal(dupMatchBody.alreadyDiscovered, true);
    assert.equal(dupMatchBody.progress.contradictions.discoveredCount, 1);

    // 5. Subsequent GET /api/case/current reflects unlocked E2 and Sarah confrontation while keeping E4 hidden
    const reloaded = await app.request('/api/case/current');
    assert.equal(reloaded.status, 200);
    const reloadedBody = (await reloaded.json()) as CurrentCaseResponse;
    const e2 = reloadedBody.caseData.evidence.find((e) => e.id === 'ev-door-log');
    const e4 = reloadedBody.caseData.evidence.find((e) => e.id === 'ev-forensics');
    assert.equal(e2?.inspected, true);
    assert.equal(e4?.inspected, false);
    assert.equal(reloadedBody.progress?.contradictions.discoveredCount, 1);
    assert.equal(reloadedBody.caseData.discoveredContradictions.length, 1);
    assert.equal(
      reloadedBody.caseData.discoveredContradictions[0]?.statementId,
      'sarah-s1'
    );
    assert.equal(
      reloadedBody.caseData.discoveredContradictions[0]?.evidenceId,
      'ev-door-log'
    );
  });

  void it('returns proper 400/404/409 error responses for invalid cases, malformed bodies, and locked state', async () => {
    const { app, store } = buildCaseTestApp('t2_detective_ved');

    // Unknown caseId -> 404
    const badCase = await app.request('/api/case/current?caseId=case-999');
    assert.equal(badCase.status, 404);

    // Invalid JSON -> 400
    const badJson = await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(badJson.status, 400);

    // Unknown evidence -> 404
    const badEvidence = await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-does-not-exist' }),
    });
    assert.equal(badEvidence.status, 404);

    // Lock case via atomic lock primitive -> mutations return 409
    await store.tryAcquireAccusationLock(CASE_01_917, 't2_detective_ved');
    const lockedInspect = await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-door-log' }),
    });
    assert.equal(lockedInspect.status, 409);
    const lockedBody = (await lockedInspect.json()) as ApiErrorResponse;
    assert.equal(lockedBody.status, 'error');
    assert.equal(lockedBody.code, 'CASE_LOCKED');
  });

  void it('enforces /api/case/accuse validation, secrecy before submit, scoring with hints, duplicate lock, and reload persistence', async () => {
    const sharedMock = new InMemoryDevvitRedisMock();

    // 1. Guest accusation blocked with 401 and zero reveal leaked
    const { app: guestApp } = buildCaseTestApp(undefined, sharedMock);
    const guestCurrent = (await (
      await guestApp.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(guestCurrent.finalVerdict, null);
    assert.equal(JSON.stringify(guestCurrent).includes('Kestrel Acquisition'), false);

    const guestAccuse = await guestApp.request('/api/case/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }),
    });
    assert.equal(guestAccuse.status, 401);

    // 2. Authenticated player: uninspected evidence rejected with 403 and case stays UNLOCKED
    const { app, store } = buildCaseTestApp('t2_accuse_perfect', sharedMock);
    const preInspectAccuse = await app.request('/api/case/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }),
    });
    assert.equal(preInspectAccuse.status, 403);
    const preInspectErr = (await preInspectAccuse.json()) as ApiErrorResponse;
    assert.equal(preInspectErr.code, 'EVIDENCE_NOT_INSPECTED');

    // Case must remain unlocked & finalVerdict still null before valid submission
    const midCurrent = (await (
      await app.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(midCurrent.finalVerdict, null);
    assert.equal(midCurrent.progress?.isLocked, false);

    // Inspect all 6 exhibits and expose all 3 contradictions + record 1 hint in store
    for (const ev of CASE_01_917.evidence) {
      await app.request('/api/case/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidenceId: ev.id }),
      });
    }
    for (const pair of [
      ['sarah-s1', 'ev-door-log'],
      ['sarah-s2', 'ev-vault-sop'],
      ['sarah-s3', 'ev-forensics'],
    ] as const) {
      await app.request('/api/case/contradict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statementId: pair[0], evidenceId: pair[1] }),
      });
    }
    await store.recordHintReveal(
      CASE_01_917,
      't2_accuse_perfect',
      'hint-1',
      '2026-12-05T10:00:00.000Z'
    );

    // 3. Concurrent duplicate accusation submissions: strictly ONE succeeds, second gets 409
    const [r1, r2] = await Promise.all([
      app.request('/api/case/accuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suspectId: 'suspect-sarah',
          evidenceIds: ['ev-forensics', 'ev-vault-sop'],
          // Attempted client manipulation to remove hint penalty
          score: 1000,
          hintsUsed: 0,
        }),
      }),
      app.request('/api/case/accuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suspectId: 'suspect-sarah',
          evidenceIds: ['ev-forensics', 'ev-vault-sop'],
        }),
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);
    const okRes = r1.status === 200 ? r1 : r2;
    const okBody = (await okRes.json()) as SubmitAccusationResponse;

    // 500 culprit + 250 (E4+E3) + 150 (3 contradictions) + 50 (6/6) + 35 (50 - 15 hint) = 985 Grade S
    assert.equal(okBody.verdict.isCorrect, true);
    assert.equal(okBody.verdict.score.totalScore, 985);
    assert.equal(okBody.verdict.score.grade, 'S');
    assert.equal(
      okBody.verdict.score.components.thoroughnessAndPrecision.hintPenalty,
      15
    );
    assert.equal(okBody.verdict.reveal.actualSuspectId, 'suspect-sarah');
    assert.equal(okBody.verdict.reveal.completeTimeline.length, 18);
    assert.equal(okBody.progress.isLocked, true);

    // 4. Subsequent repeat accusation returns 409 CASE_LOCKED
    const repeatRes = await app.request('/api/case/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suspectId: 'suspect-miller',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }),
    });
    assert.equal(repeatRes.status, 409);

    // 5. Reloading GET /api/case/current restores exact persisted finalVerdict
    const reloaded = (await (
      await app.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.ok(reloaded.finalVerdict !== null);
    assert.equal(reloaded.finalVerdict.score.totalScore, 985);
    assert.equal(reloaded.finalVerdict.score.grade, 'S');
    assert.equal(reloaded.finalVerdict.reveal.culpritName, 'Sarah Vance');
    assert.equal(reloaded.progress?.isLocked, true);

    // 6. Another user who has NOT submitted still receives finalVerdict=null (strict secrecy & isolation)
    const { app: otherUserApp } = buildCaseTestApp('t2_fresh_user', sharedMock);
    const otherCurrent = (await (
      await otherUserApp.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(otherCurrent.finalVerdict, null);
    assert.equal(
      JSON.stringify(otherCurrent).includes('Kestrel Acquisition'),
      false
    );
  });

  void it('scores incorrect accusation with forged client payload at Grade C (<= 250) and reveals actual culprit', async () => {
    const { app } = buildCaseTestApp('t2_wrong_suspect');

    // Inspect E1 & E6 only
    await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-corridor-log' }),
    });
    await app.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-dispatch-audit' }),
    });

    const accuseRes = await app.request('/api/case/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suspectId: 'suspect-james',
        evidenceIds: ['ev-corridor-log', 'ev-dispatch-audit'],
        // Malicious client manipulation attempt
        totalScore: 1000,
        grade: 'S',
        culpritId: 'suspect-james',
        verdict: 'SOLVED',
      }),
    });

    assert.equal(accuseRes.status, 200);
    const body = (await accuseRes.json()) as SubmitAccusationResponse;
    assert.equal(body.verdict.isCorrect, false);
    assert.equal(body.verdict.score.verdict, 'UNSOLVED');
    assert.equal(body.verdict.score.grade, 'C');
    assert.ok(body.verdict.score.totalScore <= 250);
    assert.equal(body.verdict.reveal.actualSuspectId, 'suspect-sarah');
    assert.equal(body.verdict.reveal.culpritName, 'Sarah Vance');
    assert.equal(body.verdict.reveal.innocenceClearances.length, 2);
  });

  void it('enforces sequential progressive hints, skip prevention, repeated/concurrent idempotency, player isolation, reload persistence, and -15pt scoring integration', async () => {
    const sharedMock = new InMemoryDevvitRedisMock();
    const { app: guestApp } = buildCaseTestApp(undefined, sharedMock);
    const { app: aliceApp } = buildCaseTestApp('t2_alice_hints', sharedMock);
    const { app: bobApp } = buildCaseTestApp('t2_bob_hints', sharedMock);

    // 1. Guest secrecy & 401 write guard
    const guestHintsRes = await guestApp.request('/api/case/hints');
    assert.equal(guestHintsRes.status, 200);
    const guestHintsBody = (await guestHintsRes.json()) as HintsStatusResponse;
    assert.equal(guestHintsBody.isAuthenticated, false);
    assert.equal(guestHintsBody.currentLevel, 0);
    assert.equal(guestHintsBody.maxHints, 3);
    assert.equal(guestHintsBody.nextLevel, 1);
    assert.deepEqual(guestHintsBody.revealedHints, []);

    const guestHintWrite = await guestApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 1 }),
    });
    assert.equal(guestHintWrite.status, 401);

    // 2. Invalid/unavailable cases return 404; malformed JSON returns 400
    assert.equal(
      (await aliceApp.request('/api/case/hints?caseId=case-unknown')).status,
      404
    );
    assert.equal(
      (
        await aliceApp.request('/api/case/hint?caseId=case-unknown', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level: 1 }),
        })
      ).status,
      404
    );
    const malformedRes = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(malformedRes.status, 400);

    // 3. Initial GET /api/case/current hides all 3 canonical hints
    const initialCurrent = (await (
      await aliceApp.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.deepEqual(initialCurrent.caseData.revealedHints, []);
    const initialSerialized = JSON.stringify(initialCurrent);
    for (const h of CASE_01_917.solution.hints) {
      assert.equal(initialSerialized.includes(h.title), false);
      assert.equal(initialSerialized.includes(h.text), false);
    }

    // 4. Attempting to skip straight to Level 2 or 3 is rejected with 400 HINT_SEQUENCE_ERROR
    const skip2 = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 2 }),
    });
    assert.equal(skip2.status, 400);
    const skip2Body = (await skip2.json()) as ApiErrorResponse;
    assert.equal(skip2Body.code, 'HINT_SEQUENCE_ERROR');

    // 5. Concurrent simultaneous requests for Level 1 unlock only once without advancing to Level 2
    const [c1, c2] = await Promise.all([
      aliceApp.request('/api/case/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: 1 }),
      }),
      aliceApp.request('/api/case/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: 1 }),
      }),
    ]);
    assert.equal(c1.status, 200);
    assert.equal(c2.status, 200);
    const c1Body = (await c1.json()) as RequestHintResponse;
    const c2Body = (await c2.json()) as RequestHintResponse;
    assert.equal(c1Body.hint.id, 'hint-1');
    assert.equal(c2Body.hint.id, 'hint-1');
    assert.equal(c1Body.hint.levelLabel, 'Gentle Nudge');
    assert.equal(c1Body.hint.text, CASE_01_917.solution.hints[0]?.text);
    assert.equal(c1Body.currentLevel, 1);
    assert.equal(c2Body.currentLevel, 1);
    assert.equal(c1Body.progress.hintsUsedCount, 1);
    assert.equal(c2Body.progress.hintsUsedCount, 1);
    // Exactly one request performed the initial unlock; the other observed alreadyUnlocked=true
    assert.deepEqual(
      [c1Body.alreadyUnlocked, c2Body.alreadyUnlocked].sort(),
      [false, true]
    );

    // 6. Repeated sequential request for Level 1 stays idempotent and never reveals Level 2
    const repeat1Res = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 1 }),
    });
    assert.equal(repeat1Res.status, 200);
    const repeat1Body = (await repeat1Res.json()) as RequestHintResponse;
    assert.equal(repeat1Body.alreadyUnlocked, true);
    assert.equal(repeat1Body.hint.id, 'hint-1');
    assert.equal(repeat1Body.currentLevel, 1);
    assert.equal(repeat1Body.progress.hintsUsedCount, 1);

    // 7. Skipping directly to Level 3 while at Level 1 is rejected
    const skip3 = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 3 }),
    });
    assert.equal(skip3.status, 400);
    assert.equal(((await skip3.json()) as ApiErrorResponse).code, 'HINT_SEQUENCE_ERROR');

    // 8. Unlock Level 2 -> reload persists Levels 1 & 2 while keeping Level 3 sealed
    const level2Res = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 2 }),
    });
    assert.equal(level2Res.status, 200);
    const level2Body = (await level2Res.json()) as RequestHintResponse;
    assert.equal(level2Body.alreadyUnlocked, false);
    assert.equal(level2Body.hint.id, 'hint-2');
    assert.equal(level2Body.hint.levelLabel, 'Investigative Direction');
    assert.equal(level2Body.currentLevel, 2);
    assert.equal(level2Body.nextLevel, 3);
    assert.equal(level2Body.allHintsUnlocked, false);

    // Reload via GET /api/case/current & GET /api/case/hints
    const reloadedAlice = (await (
      await aliceApp.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(reloadedAlice.caseData.revealedHints.length, 2);
    assert.deepEqual(
      reloadedAlice.caseData.revealedHints.map((h) => h.id),
      ['hint-1', 'hint-2']
    );
    assert.equal(
      JSON.stringify(reloadedAlice).includes(
        CASE_01_917.solution.hints[2]?.title ?? ''
      ),
      false
    );

    // 9. Multi-player isolation: Bob still has 0 hints and cannot skip to Level 2
    const bobCurrent = (await (
      await bobApp.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.deepEqual(bobCurrent.caseData.revealedHints, []);
    assert.equal(bobCurrent.progress?.hintsUsedCount, 0);
    assert.equal(
      (
        await bobApp.request('/api/case/hint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level: 2 }),
        })
      ).status,
      400
    );

    // 10. Unlock Level 3 -> allHintsUnlocked=true; further empty request returns 409 ALL_HINTS_UNLOCKED
    const level3Res = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 3 }),
    });
    assert.equal(level3Res.status, 200);
    const level3Body = (await level3Res.json()) as RequestHintResponse;
    assert.equal(level3Body.hint.id, 'hint-3');
    assert.equal(level3Body.hint.levelLabel, 'Strong Clue');
    assert.equal(level3Body.currentLevel, 3);
    assert.equal(level3Body.nextLevel, null);
    assert.equal(level3Body.allHintsUnlocked, true);
    assert.equal(level3Body.progress.hintsUsedCount, 3);

    const extraEmptyRes = await aliceApp.request('/api/case/hint', {
      method: 'POST',
    });
    assert.equal(extraEmptyRes.status, 409);
    assert.equal(
      ((await extraEmptyRes.json()) as ApiErrorResponse).code,
      'ALL_HINTS_UNLOCKED'
    );

    // 11. Scoring integration: inspect all 6 exhibits, link all 3 contradictions, submit Sarah + E4+E2
    // Expected score: 500 + 250 + 150 + (50 coverage + (50 - 3*15) precision) = 955 (Grade S)
    for (const item of CASE_01_917.evidence) {
      await aliceApp.request('/api/case/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidenceId: item.id }),
      });
    }
    for (const pair of [
      { statementId: 'sarah-s1', evidenceId: 'ev-door-log' },
      { statementId: 'sarah-s2', evidenceId: 'ev-vault-sop' },
      { statementId: 'sarah-s3', evidenceId: 'ev-forensics' },
    ]) {
      await aliceApp.request('/api/case/contradict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pair),
      });
    }

    const accuseRes = await aliceApp.request('/api/case/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }),
    });
    assert.equal(accuseRes.status, 200);
    const accuseBody = (await accuseRes.json()) as SubmitAccusationResponse;
    assert.equal(
      accuseBody.verdict.score.components.thoroughnessAndPrecision.hintsUsed,
      3
    );
    assert.equal(
      accuseBody.verdict.score.components.thoroughnessAndPrecision.hintPenalty,
      45
    );
    assert.equal(
      accuseBody.verdict.score.components.thoroughnessAndPrecision
        .precisionPoints,
      5
    );
    assert.equal(accuseBody.verdict.score.totalScore, 955);
    assert.equal(accuseBody.verdict.score.grade, 'S');

    // Locked case rejects further hint writes with 409 CASE_LOCKED
    const lockedHintRes = await aliceApp.request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 1 }),
    });
    assert.equal(lockedHintRes.status, 409);
    assert.equal(
      ((await lockedHintRes.json()) as ApiErrorResponse).code,
      'CASE_LOCKED'
    );
  });

  void it('returns structured 500 STORAGE_ERROR without leaking hint text when persistence fails', async () => {
    const baseStore = createInvestigationStore(new InMemoryDevvitRedisMock());
    const failingWriteStore = {
      ...baseStore,
      recordHintReveal: () => Promise.reject(new Error('Redis write timeout')),
    };

    const app = new Hono();
    app.route(
      '/api/case',
      createCaseRouter({
        getContext: () => ({ userId: 't2_storage_fail' }),
        store: failingWriteStore,
      })
    );

    const res = await attachErrorHandlers(app).request('/api/case/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: 1 }),
    });
    assert.equal(res.status, 500);
    const text = await res.text();
    const body = JSON.parse(text) as ApiErrorResponse;
    assert.equal(body.code, 'STORAGE_ERROR');
    // Must NEVER leak canonical hint text if persistence failed
    assert.equal(
      text.includes(CASE_01_917.solution.hints[0]?.title ?? ''),
      false
    );
    assert.equal(
      text.includes(CASE_01_917.solution.hints[0]?.text ?? ''),
      false
    );

    const failingReadStore = {
      ...baseStore,
      getState: () => Promise.reject(new Error('Redis connection refused')),
    };
    const readFailApp = new Hono();
    readFailApp.route(
      '/api/case',
      createCaseRouter({
        getContext: () => ({ userId: 't2_storage_fail' }),
        store: failingReadStore,
      })
    );
    const getHintsFail = await attachErrorHandlers(readFailApp).request(
      '/api/case/hints'
    );
    assert.equal(getHintsFail.status, 500);
    assert.equal(
      ((await getHintsFail.json()) as ApiErrorResponse).code,
      'STORAGE_ERROR'
    );
  });

  void it('serves authoritative leaderboard with score/timestamp ordering, excludes incomplete players, rejects tampering, protects guest/privacy, and persists across reloads', async () => {
    const sharedMock = new InMemoryDevvitRedisMock();
    const { app: guestApp } = buildCaseTestApp(undefined, sharedMock);

    // 1. Empty leaderboard + invalid caseId 404 + invalid pagination 400 + client POST write rejected 404
    const emptyRes = await guestApp.request('/api/case/leaderboard');
    assert.equal(emptyRes.status, 200);
    const emptyBody = (await emptyRes.json()) as LeaderboardResponse;
    assert.equal(emptyBody.isAuthenticated, false);
    assert.equal(emptyBody.totalPlayers, 0);
    assert.deepEqual(emptyBody.entries, []);
    assert.equal(emptyBody.currentPlayer, null);

    assert.equal(
      (await guestApp.request('/api/case/leaderboard?caseId=does-not-exist'))
        .status,
      404
    );
    assert.equal(
      (await guestApp.request('/api/case/leaderboard?limit=0')).status,
      400
    );
    assert.equal(
      (await guestApp.request('/api/case/leaderboard?offset=-2')).status,
      400
    );
    assert.equal(
      (
        await guestApp.request('/api/case/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ totalScore: 1000, displayName: 'Cheater' }),
        })
      ).status,
      404
    );

    // Helper to complete a player's full investigation + accusation
    const completeCaseForPlayer = async (
      userId: string,
      username: string,
      completedAtIso: string,
      options: {
        suspectId: string;
        evidenceIds: [string, string];
        hints?: number;
        forged?: Record<string, unknown>;
      }
    ) => {
      const { app } = buildCaseTestApp(userId, sharedMock, {
        username,
        now: () => completedAtIso,
      });
      for (const item of CASE_01_917.evidence) {
        await app.request('/api/case/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ evidenceId: item.id }),
        });
      }
      for (const pair of [
        { statementId: 'sarah-s1', evidenceId: 'ev-door-log' },
        { statementId: 'sarah-s2', evidenceId: 'ev-vault-sop' },
        { statementId: 'sarah-s3', evidenceId: 'ev-forensics' },
      ]) {
        await app.request('/api/case/contradict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pair),
        });
      }
      for (let h = 1; h <= (options.hints ?? 0); h += 1) {
        await app.request('/api/case/hint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level: h }),
        });
      }
      const res = await app.request('/api/case/accuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suspectId: options.suspectId,
          evidenceIds: options.evidenceIds,
          ...(options.forged ?? {}),
        }),
      });
      assert.equal(res.status, 200);
      return (await res.json()) as SubmitAccusationResponse;
    };

    // 2. Incomplete player inspects exhibits & links contradictions WITHOUT submitting accusation
    const { app: incompleteApp } = buildCaseTestApp(
      't2_incomplete_detective',
      sharedMock,
      { username: 'StillInvestigating' }
    );
    await incompleteApp.request('/api/case/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidenceId: 'ev-forensics' }),
    });

    // 3. Three players complete with different scores / tie-breakers & one attempts client score/name tampering
    const pLate1000 = await completeCaseForPlayer(
      't2_player_late1000',
      'LatePerfect',
      '2026-12-05T10:10:00.000Z',
      {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }
    );
    assert.equal(pLate1000.verdict.score.totalScore, 1000);
    assert.equal(pLate1000.verdict.rank, 1);

    const pEarly1000 = await completeCaseForPlayer(
      't2_player_early1000',
      'EarlyPerfect',
      '2026-12-05T10:01:00.000Z',
      {
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-vault-sop'],
      }
    );
    assert.equal(pEarly1000.verdict.score.totalScore, 1000);
    assert.equal(pEarly1000.verdict.rank, 1); // Earlier completion beats LatePerfect!

    const pTamperWrong = await completeCaseForPlayer(
      't2_player_tamper',
      'HonestHandle',
      '2026-12-05T10:00:00.000Z',
      {
        suspectId: 'suspect-miller',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
        hints: 1,
        forged: {
          totalScore: 1000,
          grade: 'S',
          rank: 1,
          displayName: 'u/ForgedAdmin',
        },
      }
    );
    assert.equal(pTamperWrong.verdict.score.grade, 'C');
    assert.ok(pTamperWrong.verdict.score.totalScore <= 250);
    assert.equal(pTamperWrong.verdict.rank, 3);

    // 4. Incomplete player MUST NOT appear on leaderboard and gets currentPlayer=null
    const lbIncomplete = (await (
      await incompleteApp.request('/api/case/leaderboard')
    ).json()) as LeaderboardResponse;
    assert.equal(lbIncomplete.isAuthenticated, true);
    assert.equal(lbIncomplete.totalPlayers, 3);
    assert.equal(lbIncomplete.currentPlayer, null);
    assert.equal(
      JSON.stringify(lbIncomplete).includes('StillInvestigating'),
      false
    );

    // 5. Verify exact deterministic ranking, trusted displayName, and zero private ID exposure
    const { app: lateApp } = buildCaseTestApp('t2_player_late1000', sharedMock);
    const lbLate = (await (
      await lateApp.request('/api/case/leaderboard?offset=0&limit=2')
    ).json()) as LeaderboardResponse;
    assert.equal(lbLate.totalPlayers, 3);
    assert.equal(lbLate.hasMore, true);
    assert.deepEqual(
      lbLate.entries.map((e) => ({
        rank: e.rank,
        displayName: e.displayName,
        totalScore: e.totalScore,
        grade: e.grade,
        isCurrentUser: e.isCurrentUser,
      })),
      [
        {
          rank: 1,
          displayName: 'u/EarlyPerfect',
          totalScore: 1000,
          grade: 'S',
          isCurrentUser: false,
        },
        {
          rank: 2,
          displayName: 'u/LatePerfect',
          totalScore: 1000,
          grade: 'S',
          isCurrentUser: true,
        },
      ]
    );
    assert.equal(lbLate.currentPlayer?.rank, 2);

    // Page 2 shows HonestHandle (tampered name/score ignored!)
    const lbPage2 = (await (
      await lateApp.request('/api/case/leaderboard?offset=2&limit=2')
    ).json()) as LeaderboardResponse;
    assert.equal(lbPage2.hasMore, false);
    assert.equal(lbPage2.entries.length, 1);
    assert.equal(lbPage2.entries[0]?.displayName, 'u/HonestHandle');
    assert.equal(lbPage2.entries[0]?.grade, 'C');
    assert.equal(lbPage2.entries[0]?.verdict, 'UNSOLVED');
    assert.equal(lbPage2.currentPlayer?.rank, 2); // Off-page currentPlayer still resolved!

    // Guest sees public standings with currentPlayer=null and zero fabricated guest username or internal userIds
    const lbGuest = (await (
      await guestApp.request('/api/case/leaderboard')
    ).json()) as LeaderboardResponse;
    assert.equal(lbGuest.isAuthenticated, false);
    assert.equal(lbGuest.currentPlayer, null);
    assert.equal(lbGuest.entries.length, 3);
    const guestJson = JSON.stringify(lbGuest);
    for (const secret of [
      't2_player_late1000',
      't2_player_early1000',
      't2_player_tamper',
      'ForgedAdmin',
    ]) {
      assert.equal(guestJson.includes(secret), false);
    }

    // 6. Reload persistence: GET /api/case/current restores exact updated rank (#2 of 3)
    const reloaded = (await (
      await lateApp.request('/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(reloaded.finalVerdict?.rank, 2);
    assert.equal(reloaded.finalVerdict?.totalRankedPlayers, 3);
  });

  void it('returns structured 500 STORAGE_ERROR when Redis fails on GET /api/case/leaderboard', async () => {
    const baseStore = createInvestigationStore(new InMemoryDevvitRedisMock());
    const failingStore = {
      ...baseStore,
      getLeaderboardPage: () => Promise.reject(new Error('Redis ZRANGE failed')),
    };

    const app = new Hono();
    app.route(
      '/api/case',
      createCaseRouter({
        getContext: () => ({ userId: 't2_lb_err' }),
        store: failingStore,
      })
    );

    const res = await attachErrorHandlers(app).request('/api/case/leaderboard');
    assert.equal(res.status, 500);
    const body = (await res.json()) as ApiErrorResponse;
    assert.equal(body.code, 'STORAGE_ERROR');
  });
});
