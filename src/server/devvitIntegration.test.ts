import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { context as devvitContext, runWithContext } from '@devvit/server';
import { Hono } from 'hono';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  InspectEvidenceResponse,
  LeaderboardResponse,
  RequestHintResponse,
  SubmitAccusationResponse,
} from '../shared/types/session.ts';
import { CASE_01_917 } from './cases/case-01-917.ts';
import { buildPostNavigateUrl } from './core/post.ts';
import { createCaseRouter } from './routes/caseRoutes.ts';
import { attachErrorHandlers } from './routes/healthRouter.ts';
import { InMemoryDevvitRedisMock } from './storage/mockRedis.ts';
import { createInvestigationStore } from './storage/redisStore.ts';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '..', '..');

void describe('Devvit production readiness & complete 11-step server flow integration', () => {
  void it('validates devvit.json production configuration and confirms production server uses real Devvit Redis without mock fallback', () => {
    const devvitJsonPath = path.join(PROJECT_ROOT, 'devvit.json');
    const config = JSON.parse(fs.readFileSync(devvitJsonPath, 'utf8')) as {
      name: string;
      permissions?: {
        redis?: boolean;
        reddit?: { enable?: boolean; scope?: string };
        http?: { enable?: boolean; domains?: string[] };
      };
      post?: {
        dir?: string;
        entrypoints?: {
          default?: { entry?: string; height?: string };
          game?: { entry?: string };
        };
      };
      server?: { dir?: string; entry?: string };
      menu?: { items?: { endpoint?: string; location?: string }[] };
      triggers?: { onAppInstall?: string };
      scripts?: { dev?: string; build?: string };
    };

    assert.equal(config.name, 'case24-detective');
    assert.equal(config.permissions?.redis, true);
    assert.equal(config.permissions?.reddit?.enable, true);
    assert.equal(config.permissions?.reddit?.scope, 'user');
    // Zero external HTTP domains required (strict CSP compatibility)
    assert.equal(config.permissions?.http, undefined);
    assert.equal(config.post?.dir, 'dist/client');
    assert.equal(config.post?.entrypoints?.default?.entry, 'splash.html');
    assert.equal(config.post?.entrypoints?.game?.entry, 'game.html');
    assert.equal(config.server?.dir, 'dist/server');
    assert.equal(config.server?.entry, 'index.cjs');
    assert.equal(
      config.menu?.items?.[0]?.endpoint,
      '/internal/menu/post-create'
    );
    assert.equal(
      config.triggers?.onAppInstall,
      '/internal/triggers/on-app-install'
    );

    // Production API router must bind directly to @devvit/web/server redis and NEVER import mockRedis
    const apiSource = fs.readFileSync(
      path.join(PROJECT_ROOT, 'src', 'server', 'routes', 'api.ts'),
      'utf8'
    );
    assert.ok(apiSource.includes("from '@devvit/web/server'"));
    assert.ok(
      apiSource.includes('const devvitRedisClient: DevvitRedisClient = redis;')
    );
    assert.equal(apiSource.includes('mockRedis'), false);
    assert.equal(apiSource.includes('InMemoryDevvitRedisMock'), false);
  });

  void it('builds valid Reddit post navigation URLs stripping t3_ prefix when needed', () => {
    assert.equal(
      buildPostNavigateUrl(
        {
          id: 't3_abc123',
          url: 'https://www.reddit.com/r/case24/comments/abc123/the_917_case/',
        },
        'case24'
      ),
      'https://www.reddit.com/r/case24/comments/abc123/the_917_case/'
    );
    assert.equal(
      buildPostNavigateUrl(
        {
          id: 't3_abc123',
          permalink: '/r/case24/comments/abc123/the_917_case/',
        },
        'case24'
      ),
      'https://www.reddit.com/r/case24/comments/abc123/the_917_case/'
    );
    assert.equal(
      buildPostNavigateUrl({ id: 't3_abc123' }, 'case24'),
      'https://www.reddit.com/r/case24/comments/abc123'
    );
    assert.equal(buildPostNavigateUrl({ id: '' }, undefined), null);
  });

  void it('executes complete investigation -> hints -> accusation -> reveal -> score -> leaderboard -> reload flow via real Devvit AsyncLocalStorage context', async () => {
    const sharedMockRedis = new InMemoryDevvitRedisMock();
    const store = createInvestigationStore(sharedMockRedis);

    const usernamesById = new Map<string, string>([
      ['t2_detective_one', 'DetectiveOne'],
      ['t2_detective_two', 'DetectiveTwo'],
    ]);

    let clockMs = Date.parse('2026-12-05T12:00:00.000Z');
    const nextIso = () => {
      clockMs += 1000;
      return new Date(clockMs).toISOString();
    };

    const app = new Hono();
    app.route(
      '/api/case',
      createCaseRouter({
        // Uses the REAL @devvit/server AsyncLocalStorage context proxy
        getContext: () => devvitContext,
        getCurrentUsername: async () =>
          devvitContext.userId
            ? usernamesById.get(devvitContext.userId)
            : undefined,
        store,
        now: nextIso,
      })
    );
    const server = attachErrorHandlers(app);

    const requestAsUser = (
      userId: string | undefined,
      url: string,
      init?: RequestInit
    ) =>
      runWithContext(
        {
          userId,
          postId: 't3_case24post',
          subredditName: 'case24_playtest',
        } as unknown as Parameters<typeof runWithContext>[0],
        async () => await server.request(url, init)
      );

    // 1. Open Case & Read Briefing + verify Cache-Control: no-store
    const openRes = await requestAsUser('t2_detective_one', '/api/case/current');
    assert.equal(openRes.status, 200);
    assert.equal(openRes.headers.get('cache-control'), 'no-store');
    const initialLoad = (await openRes.json()) as CurrentCaseResponse;
    assert.equal(initialLoad.isAuthenticated, true);
    assert.equal(initialLoad.caseData.metadata.title, 'THE 9:17 CASE');
    assert.equal(initialLoad.finalVerdict, null);
    assert.equal(initialLoad.caseData.revealedHints.length, 0);

    // 2. Inspect all 6 exhibits E1-E6
    for (const ev of CASE_01_917.evidence) {
      const inspectRes = await requestAsUser(
        't2_detective_one',
        '/api/case/inspect',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ evidenceId: ev.id }),
        }
      );
      assert.equal(inspectRes.status, 200);
      const inspectBody = (await inspectRes.json()) as InspectEvidenceResponse;
      assert.equal(inspectBody.evidence.inspected, true);
    }

    // 3. Connect Contradictions (1 wrong link + 3 canonical contradictions)
    const wrongRes = await requestAsUser(
      't2_detective_one',
      '/api/case/contradict',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          statementId: 'miller-s1',
          evidenceId: 'ev-door-log',
        }),
      }
    );
    assert.equal(wrongRes.status, 200);
    assert.equal(
      ((await wrongRes.json()) as ContradictionEvaluationResponse).matched,
      false
    );

    for (const [statementId, evidenceId] of [
      ['sarah-s1', 'ev-door-log'],
      ['sarah-s2', 'ev-vault-sop'],
      ['sarah-s3', 'ev-forensics'],
    ] as const) {
      const matchRes = await requestAsUser(
        't2_detective_one',
        '/api/case/contradict',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ statementId, evidenceId }),
        }
      );
      assert.equal(matchRes.status, 200);
      assert.equal(
        ((await matchRes.json()) as ContradictionEvaluationResponse).matched,
        true
      );
    }

    // 4. Request Progressive Hints sequentially (Level 1 -> Level 2)
    for (const level of [1, 2]) {
      const hRes = await requestAsUser('t2_detective_one', '/api/case/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level }),
      });
      assert.equal(hRes.status, 200);
      assert.equal(
        ((await hRes.json()) as RequestHintResponse).currentLevel,
        level
      );
    }

    // Mid-investigation reload verifies persistence and strict cross-player isolation
    const midReload = (await (
      await requestAsUser('t2_detective_one', '/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(midReload.progress?.evidence.inspectedCount, 6);
    assert.equal(midReload.caseData.timeline.length, 18);
    assert.equal(midReload.progress?.contradictions.discoveredCount, 3);
    assert.equal(midReload.progress?.contradictions.wrongAttempts, 1);
    assert.equal(midReload.caseData.revealedHints.length, 2);

    const p2Fresh = (await (
      await requestAsUser('t2_detective_two', '/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(p2Fresh.progress?.evidence.inspectedCount, 0);
    assert.equal(p2Fresh.caseData.revealedHints.length, 0);

    // 5. Submit Final Accusation -> Reveal Case -> Score (960/1000 Grade S) -> Leaderboard
    const accuseRes = await requestAsUser('t2_detective_one', '/api/case/accuse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suspectId: 'suspect-sarah',
        evidenceIds: ['ev-forensics', 'ev-door-log'],
      }),
    });
    assert.equal(accuseRes.status, 200);
    const accuseBody = (await accuseRes.json()) as SubmitAccusationResponse;
    assert.equal(accuseBody.verdict.isCorrect, true);
    assert.equal(accuseBody.verdict.score.totalScore, 960);
    assert.equal(accuseBody.verdict.score.grade, 'S');
    assert.equal(accuseBody.verdict.rank, 1);
    assert.equal(accuseBody.verdict.reveal.culpritName, 'Sarah Vance');
    assert.equal(accuseBody.verdict.reveal.completeTimeline.length, 18);

    // Player 2 completes cleanly for 1000/1000 -> shifts Player 1 to #2 of 2
    for (const ev of CASE_01_917.evidence) {
      await requestAsUser('t2_detective_two', '/api/case/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidenceId: ev.id }),
      });
    }
    for (const [statementId, evidenceId] of [
      ['sarah-s1', 'ev-door-log'],
      ['sarah-s2', 'ev-vault-sop'],
      ['sarah-s3', 'ev-forensics'],
    ] as const) {
      await requestAsUser('t2_detective_two', '/api/case/contradict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statementId, evidenceId }),
      });
    }
    const p2Accuse = (await (
      await requestAsUser('t2_detective_two', '/api/case/accuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suspectId: 'suspect-sarah',
          evidenceIds: ['ev-forensics', 'ev-vault-sop'],
        }),
      })
    ).json()) as SubmitAccusationResponse;
    assert.equal(p2Accuse.verdict.score.totalScore, 1000);
    assert.equal(p2Accuse.verdict.rank, 1);

    // 6. Leaderboard & Post-Verdict Reload + Guest Privacy
    const lb1 = (await (
      await requestAsUser('t2_detective_one', '/api/case/leaderboard')
    ).json()) as LeaderboardResponse;
    assert.equal(lb1.totalPlayers, 2);
    assert.deepEqual(
      lb1.entries.map((e) => [e.rank, e.displayName, e.totalScore, e.isCurrentUser]),
      [
        [1, 'u/DetectiveTwo', 1000, false],
        [2, 'u/DetectiveOne', 960, true],
      ]
    );
    assert.equal(lb1.currentPlayer?.rank, 2);

    const postReload = (await (
      await requestAsUser('t2_detective_one', '/api/case/current')
    ).json()) as CurrentCaseResponse;
    assert.equal(postReload.finalVerdict?.score.totalScore, 960);
    assert.equal(postReload.finalVerdict?.rank, 2);
    assert.equal(postReload.finalVerdict?.totalRankedPlayers, 2);

    const guestLb = (await (
      await requestAsUser(undefined, '/api/case/leaderboard')
    ).json()) as LeaderboardResponse;
    assert.equal(guestLb.isAuthenticated, false);
    assert.equal(guestLb.currentPlayer, null);
    assert.equal(guestLb.entries.length, 2);
    assert.equal(JSON.stringify(guestLb).includes('t2_detective'), false);
  });

  void it('returns safe structured 500 STORAGE_ERROR without leaking internal Redis errors across core routes', async () => {
    const baseStore = createInvestigationStore(new InMemoryDevvitRedisMock());
    const failingStore = {
      ...baseStore,
      getState: () =>
        Promise.reject(new Error('INTERNAL_GRPC_SECRET_HOST:6379 refused')),
    };

    const app = new Hono();
    app.route(
      '/api/case',
      createCaseRouter({
        getContext: () => ({ userId: 't2_err_user' }),
        store: failingStore,
      })
    );
    const server = attachErrorHandlers(app);

    for (const [method, url, body] of [
      ['GET', '/api/case/current', undefined],
      ['GET', '/api/case/progress', undefined],
      ['POST', '/api/case/inspect', JSON.stringify({ evidenceId: 'ev-forensics' })],
      [
        'POST',
        '/api/case/contradict',
        JSON.stringify({ statementId: 'sarah-s1', evidenceId: 'ev-door-log' }),
      ],
      [
        'POST',
        '/api/case/accuse',
        JSON.stringify({
          suspectId: 'suspect-sarah',
          evidenceIds: ['ev-forensics', 'ev-door-log'],
        }),
      ],
    ] as const) {
      const res = await server.request(url, {
        method,
        ...(body
          ? { headers: { 'Content-Type': 'application/json' }, body }
          : {}),
      });
      assert.equal(res.status, 500, `Expected 500 for ${method} ${url}`);
      const rawText = await res.text();
      assert.equal(rawText.includes('INTERNAL_GRPC_SECRET_HOST'), false);
      const parsed = JSON.parse(rawText) as { code?: string };
      assert.equal(parsed.code, 'STORAGE_ERROR');
    }
  });
});
