import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import type {
  ApiErrorResponse,
  HealthResponse,
} from '../../shared/types/health.ts';
import {
  attachErrorHandlers,
  createHealthRouter,
  type HealthDeps,
} from './healthRouter.ts';

const createTestHonoApp = (deps: HealthDeps) => {
  const app = new Hono();
  app.route('/api', createHealthRouter(deps));
  return attachErrorHandlers(app);
};

void describe('Phase 1 Hono API foundation (/api/health)', () => {
  void it('returns authenticated detective payload with HTTP 200', async () => {
    const app = createTestHonoApp({
      caseId: 'case-01-917',
      getContext: () => ({
        userId: 't2_detective1',
        postId: 't3_case917',
        subredditName: 'case24_test',
      }),
      getCurrentUsername: async () => 'detective_ved',
    });

    const res = await app.request('/api/health');
    assert.equal(res.status, 200);

    const body = (await res.json()) as HealthResponse;
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'case24-server');
    assert.equal(body.framework, 'hono');
    assert.equal(body.caseId, 'case-01-917');
    assert.equal(body.postId, 't3_case917');
    assert.equal(body.subredditName, 'case24_test');
    assert.equal(body.isAuthenticated, true);
    assert.equal(body.username, 'detective_ved');
    assert.ok(Date.parse(body.timestamp) > 0);
  });

  void it('returns clean guest response when userId is absent', async () => {
    let usernameCalled = false;
    const app = createTestHonoApp({
      caseId: 'case-01-917',
      getContext: () => ({
        postId: 't3_case917',
        subredditName: 'case24_test',
      }),
      getCurrentUsername: async () => {
        usernameCalled = true;
        return 'should_not_be_called';
      },
    });

    const res = await app.request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(usernameCalled, false);

    const body = (await res.json()) as HealthResponse;
    assert.equal(body.status, 'ok');
    assert.equal(body.isAuthenticated, false);
    assert.equal(body.username, null);
  });

  void it('returns structured JSON 500 when upstream Reddit lookup fails', async () => {
    const app = createTestHonoApp({
      caseId: 'case-01-917',
      getContext: () => ({ userId: 't2_detective1' }),
      getCurrentUsername: async () => {
        throw new Error('Reddit API unavailable');
      },
    });

    const res = await app.request('/api/health');
    assert.equal(res.status, 500);

    const body = (await res.json()) as ApiErrorResponse;
    assert.equal(body.status, 'error');
    assert.match(body.message, /Reddit API unavailable/);
  });

  void it('returns structured JSON 404 for unknown endpoints', async () => {
    const app = createTestHonoApp({
      caseId: 'case-01-917',
      getContext: () => ({}),
      getCurrentUsername: async () => undefined,
    });

    const res = await app.request('/api/unknown');
    assert.equal(res.status, 404);

    const body = (await res.json()) as ApiErrorResponse;
    assert.equal(body.status, 'error');
    assert.match(body.message, /Route not found/);
  });

  void it('serves /api/health over a live local @hono/node-server HTTP socket', async () => {
    const app = createTestHonoApp({
      caseId: 'case-01-917',
      getContext: () => ({
        userId: 't2_http_probe',
        postId: 't3_http_probe',
        subredditName: 'case24_probe',
      }),
      getCurrentUsername: async () => 'http_detective',
    });

    const server = serve({ fetch: app.fetch, port: 0 });
    const address = server.address();
    const port =
      typeof address === 'object' && address !== null ? address.port : 0;
    assert.ok(port > 0, 'Expected ephemeral HTTP port');

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      assert.equal(res.status, 200);
      const body = (await res.json()) as HealthResponse;
      assert.equal(body.status, 'ok');
      assert.equal(body.framework, 'hono');
      assert.equal(body.username, 'http_detective');
    } finally {
      server.close();
    }
  });
});
