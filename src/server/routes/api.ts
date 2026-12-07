import { Hono } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import { DEFAULT_CASE_ID } from '../core/post';
import {
  createInvestigationStore,
  type DevvitRedisClient,
  type InvestigationStore,
} from '../storage/redisStore';
import { createCaseRouter, type CaseRoutesDeps } from './caseRoutes';
import { createHealthRouter, type HealthDeps } from './healthRouter';

// Compile-time assertion verifying Devvit's installed @devvit/web/server redis satisfies DevvitRedisClient.
const devvitRedisClient: DevvitRedisClient = redis;

const defaultHealthDeps: HealthDeps = {
  caseId: DEFAULT_CASE_ID,
  getContext: () => context,
  getCurrentUsername: () => reddit.getCurrentUsername(),
};

const defaultCaseDeps: CaseRoutesDeps = {
  getContext: () => context,
  getCurrentUsername: () => reddit.getCurrentUsername(),
  store: createInvestigationStore(devvitRedisClient),
};

export type ApiRouterDeps = {
  health?: HealthDeps;
  caseRoutes?: CaseRoutesDeps;
};

export const createApiRouter = (deps?: ApiRouterDeps) => {
  const router = new Hono();
  router.route('/', createHealthRouter(deps?.health ?? defaultHealthDeps));
  router.route('/case', createCaseRouter(deps?.caseRoutes ?? defaultCaseDeps));
  return router;
};

export const api = createApiRouter();
export type { CaseRoutesDeps, HealthDeps, InvestigationStore };
