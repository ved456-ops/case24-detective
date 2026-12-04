import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Hono } from 'hono';
import type { ApiErrorResponse } from '../../shared/types/health.ts';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  InspectEvidenceResponse,
  ProgressResponse,
} from '../../shared/types/session.ts';
import { CASE_01_917 } from '../cases/case-01-917.ts';
import { InMemoryDevvitRedisMock } from '../storage/mockRedis.ts';
import { createInvestigationStore } from '../storage/redisStore.ts';
import { createCaseRouter } from './caseRoutes.ts';
import { attachErrorHandlers } from './healthRouter.ts';

const buildCaseTestApp = (
  userId?: string,
  mockRedis: InMemoryDevvitRedisMock = new InMemoryDevvitRedisMock()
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
      store,
      now: () => '2026-12-04T12:00:00.000Z',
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
});
