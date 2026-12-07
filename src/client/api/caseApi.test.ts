import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Hono } from 'hono';
import { CASE_01_917 } from '../../server/cases/case-01-917.ts';
import { createCaseRouter } from '../../server/routes/caseRoutes.ts';
import { attachErrorHandlers } from '../../server/routes/healthRouter.ts';
import { InMemoryDevvitRedisMock } from '../../server/storage/mockRedis.ts';
import { createInvestigationStore } from '../../server/storage/redisStore.ts';
import {
  CaseApiError,
  createCaseApiClient,
  type FetchLike,
} from './caseApi.ts';

const createWiredClient = (
  userId?: string,
  redisMock: InMemoryDevvitRedisMock = new InMemoryDevvitRedisMock()
) => {
  const store = createInvestigationStore(redisMock);
  const app = new Hono();
  app.route(
    '/api/case',
    createCaseRouter({
      getContext: () => ({
        userId,
        postId: 't3_phase4',
        subredditName: 'case24_test',
      }),
      store,
      now: () => '2026-12-04T15:00:00.000Z',
    })
  );
  const honoApp = attachErrorHandlers(app);

  const fetchImpl: FetchLike = (input, init) => {
    const url = typeof input === 'string' ? input : input.toString();
    return Promise.resolve(honoApp.request(url, init));
  };

  return {
    api: createCaseApiClient(fetchImpl),
    redisMock,
    store,
  };
};

void describe('Phase 4 typed caseApi client integrated with Phase 3 Hono routes (mocked Redis)', () => {
  void it('loads sanitized guest preview and surfaces 401 rejections on write calls', async () => {
    const { api } = createWiredClient(undefined);

    const current = await api.getCurrentCase();
    assert.equal(current.isAuthenticated, false);
    assert.equal(current.progress, null);
    assert.equal(current.caseData.evidence.length, 6);
    assert.equal(
      current.caseData.evidence.every((item) => item.inspected === false),
      true
    );
    assert.deepEqual(current.caseData.discoveredContradictions, []);

    const progress = await api.getProgress();
    assert.equal(progress.isAuthenticated, false);
    assert.equal(progress.progress, null);

    await assert.rejects(
      () => api.inspectEvidence('ev-door-log'),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.status, 401);
        return true;
      }
    );

    await assert.rejects(
      () => api.submitContradiction('sarah-s1', 'ev-door-log'),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.status, 401);
        return true;
      }
    );
  });

  void it('completes full authenticated investigation loop and restores state on reload', async () => {
    const sharedRedis = new InMemoryDevvitRedisMock();
    const { api } = createWiredClient('t2_detective_phase4', sharedRedis);

    // 1. Submitting contradiction before inspecting evidence fails with 403 EVIDENCE_NOT_INSPECTED
    await assert.rejects(
      () => api.submitContradiction('sarah-s1', 'ev-door-log'),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.status, 403);
        assert.equal(error.code, 'EVIDENCE_NOT_INSPECTED');
        return true;
      }
    );

    // 2. Inspect E2, E3, E4
    const inspectE2 = await api.inspectEvidence('ev-door-log');
    assert.equal(inspectE2.evidence.inspected, true);
    assert.equal(inspectE2.unlockedTimelineEvents.length, 2);
    assert.equal(inspectE2.progress.evidence.inspectedCount, 1);

    await api.inspectEvidence('ev-vault-sop');
    await api.inspectEvidence('ev-forensics');

    // 3. Submit invalid contradiction -> neutral non-spoiler mismatch
    const mismatch = await api.submitContradiction('miller-s1', 'ev-door-log');
    assert.equal(mismatch.matched, false);
    assert.equal(mismatch.contradictionId, null);
    assert.equal(mismatch.feedback.includes('Sarah'), false);
    assert.equal(mismatch.feedback.includes('sarah-s1'), false);
    assert.equal(mismatch.progress.contradictions.wrongAttempts, 1);

    // 4. Link all three canonical contradictions through the server
    const c1 = await api.submitContradiction('sarah-s1', 'ev-door-log');
    assert.equal(c1.matched, true);
    assert.equal(c1.contradictionId, 'c-alibi');

    const c2 = await api.submitContradiction('sarah-s2', 'ev-vault-sop');
    assert.equal(c2.matched, true);
    assert.equal(c2.contradictionId, 'c-method');

    const c3 = await api.submitContradiction('sarah-s3', 'ev-forensics');
    assert.equal(c3.matched, true);
    assert.equal(c3.contradictionId, 'c-forensic');
    assert.equal(c3.progress.contradictions.discoveredCount, 3);

    // 5. Simulate full page reload with a brand-new client instance backed by same Redis
    const { api: reloadedApi } = createWiredClient(
      't2_detective_phase4',
      sharedRedis
    );
    const reloaded = await reloadedApi.getCurrentCase();
    assert.equal(reloaded.isAuthenticated, true);
    assert.equal(reloaded.progress?.evidence.inspectedCount, 3);
    assert.equal(reloaded.progress?.contradictions.discoveredCount, 3);
    assert.equal(reloaded.caseData.discoveredContradictions.length, 3);
    assert.deepEqual(
      reloaded.caseData.discoveredContradictions.map((c) => c.id),
      ['c-alibi', 'c-method', 'c-forensic']
    );

    // Uninspected E5 must STILL remain hidden after reload
    const e5 = reloaded.caseData.evidence.find(
      (item) => item.id === 'ev-it-telemetry'
    );
    assert.equal(e5?.inspected, false);
    assert.equal(reloaded.finalVerdict, null);
    assert.equal(
      JSON.stringify(reloaded).includes('Kestrel Acquisition'),
      false
    );

    // 6. Submit final accusation with E4+E2 via caseApi -> returns Case Reveal & Score, blocks repeat, survives reload
    const accuseRes = await reloadedApi.submitAccusation('suspect-sarah', [
      'ev-forensics',
      'ev-door-log',
    ]);
    assert.equal(accuseRes.verdict.isCorrect, true);
    assert.equal(accuseRes.verdict.reveal.culpritName, 'Sarah Vance');
    assert.equal(accuseRes.verdict.score.grade, 'S');
    assert.equal(accuseRes.progress.isLocked, true);

    await assert.rejects(
      () =>
        reloadedApi.submitAccusation('suspect-sarah', [
          'ev-forensics',
          'ev-door-log',
        ]),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.status, 409);
        assert.equal(error.code, 'CASE_LOCKED');
        return true;
      }
    );

    const { api: postAccuseReloadApi } = createWiredClient(
      't2_detective_phase4',
      sharedRedis
    );
    const afterReload = await postAccuseReloadApi.getCurrentCase();
    assert.ok(afterReload.finalVerdict !== null);
    assert.equal(
      afterReload.finalVerdict.score.totalScore,
      accuseRes.verdict.score.totalScore
    );
    assert.equal(afterReload.finalVerdict.reveal.completeTimeline.length, 18);
  });

  void it('handles 409 CASE_LOCKED, network failures, and malformed server responses cleanly', async () => {
    const { api, store } = createWiredClient('t2_locked_user');
    await store.tryAcquireAccusationLock(CASE_01_917, 't2_locked_user');

    await assert.rejects(
      () => api.inspectEvidence('ev-corridor-log'),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.status, 409);
        assert.equal(error.code, 'CASE_LOCKED');
        return true;
      }
    );

    const networkFailApi = createCaseApiClient(() =>
      Promise.reject(new TypeError('Failed to fetch'))
    );
    await assert.rejects(
      () => networkFailApi.getCurrentCase(),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.isNetworkError, true);
        assert.equal(error.code, 'NETWORK_ERROR');
        return true;
      }
    );

    const invalidPayloadApi = createCaseApiClient(() =>
      Promise.resolve(
        new Response('<html>502 Bad Gateway</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        })
      )
    );
    await assert.rejects(
      () => invalidPayloadApi.getCurrentCase(),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.code, 'INVALID_SERVER_RESPONSE');
        return true;
      }
    );

    // Progressive hint client checks: sequential unlock, skip error, network & invalid payload errors
    const { api: hintApi } = createWiredClient('t2_hint_client');
    await assert.rejects(
      () => hintApi.requestHint(2),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.status, 400);
        assert.equal(error.code, 'HINT_SEQUENCE_ERROR');
        return true;
      }
    );

    const h1 = await hintApi.requestHint(1);
    assert.equal(h1.hint.order, 1);
    assert.equal(h1.currentLevel, 1);
    assert.equal(h1.nextLevel, 2);
    assert.equal(h1.progress.hintsUsedCount, 1);

    const h1Repeat = await hintApi.requestHint(1);
    assert.equal(h1Repeat.alreadyUnlocked, true);
    assert.equal(h1Repeat.currentLevel, 1);

    await assert.rejects(
      () => networkFailApi.requestHint(1),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.isNetworkError, true);
        assert.equal(error.code, 'NETWORK_ERROR');
        return true;
      }
    );

    await assert.rejects(
      () => invalidPayloadApi.requestHint(1),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.code, 'INVALID_SERVER_RESPONSE');
        return true;
      }
    );

    // Leaderboard client checks: retrieval, pagination, network & invalid payload errors
    const lbEmpty = await hintApi.getLeaderboard({ offset: 0, limit: 10 });
    assert.equal(lbEmpty.totalPlayers, 0);
    assert.deepEqual(lbEmpty.entries, []);

    await assert.rejects(
      () => networkFailApi.getLeaderboard(),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.isNetworkError, true);
        assert.equal(error.code, 'NETWORK_ERROR');
        return true;
      }
    );

    await assert.rejects(
      () => invalidPayloadApi.getLeaderboard(),
      (error: unknown) => {
        assert.ok(error instanceof CaseApiError);
        assert.equal(error.code, 'INVALID_SERVER_RESPONSE');
        return true;
      }
    );
  });
});
