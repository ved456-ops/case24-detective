import { Hono } from 'hono';
import type { ApiErrorResponse } from '../../shared/types/health';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  InspectEvidenceResponse,
  ProgressResponse,
} from '../../shared/types/session';
import {
  DEFAULT_CASE_ID,
  getCaseById,
} from '../cases/registry.ts';
import type { ServerCaseDefinition } from '../cases/types';
import { evaluateContradictionPair } from '../engine/contradictions.ts';
import {
  getTimelineEventsUnlockedByEvidence,
  sanitizeCaseForPlayer,
  shapeInspectedEvidence,
  toPlayerProgress,
} from '../engine/sanitizer.ts';
import type { InvestigationStore } from '../storage/redisStore.ts';

export type CaseRoutesDeps = {
  getContext: () => {
    userId?: string | undefined;
    postId?: string | undefined;
    subredditName?: string | undefined;
  };
  store: InvestigationStore;
  now?: () => string;
};

const resolveRequestedCase = (
  caseIdQuery: string | undefined
): ServerCaseDefinition | null => {
  const requestedId = caseIdQuery ?? DEFAULT_CASE_ID;
  return getCaseById(requestedId);
};

const parseJsonBodySafe = async (
  readJson: () => Promise<unknown>
): Promise<{ ok: true; value: unknown } | { ok: false }> => {
  try {
    const value = await readJson();
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
};

export const createCaseRouter = (deps: CaseRoutesDeps) => {
  const router = new Hono();
  const getNow = deps.now ?? (() => new Date().toISOString());

  router.get('/current', async (c) => {
    const caseDef = resolveRequestedCase(c.req.query('caseId'));
    if (!caseDef) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested case was not found.' },
        404
      );
    }

    const ctx = deps.getContext();
    const userId = ctx.userId?.trim();

    if (!userId) {
      return c.json<CurrentCaseResponse>(
        {
          isAuthenticated: false,
          caseData: sanitizeCaseForPlayer(caseDef, null),
          progress: null,
        },
        200
      );
    }

    const state = await deps.store.getState(caseDef, userId);
    return c.json<CurrentCaseResponse>(
      {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(caseDef, state),
        progress: toPlayerProgress(caseDef, state),
      },
      200
    );
  });

  router.get('/progress', async (c) => {
    const caseDef = resolveRequestedCase(c.req.query('caseId'));
    if (!caseDef) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested case was not found.' },
        404
      );
    }

    const ctx = deps.getContext();
    const userId = ctx.userId?.trim();

    if (!userId) {
      return c.json<ProgressResponse>(
        {
          isAuthenticated: false,
          caseId: caseDef.metadata.id,
          progress: null,
        },
        200
      );
    }

    const state = await deps.store.getState(caseDef, userId);
    return c.json<ProgressResponse>(
      {
        isAuthenticated: true,
        caseId: caseDef.metadata.id,
        progress: toPlayerProgress(caseDef, state),
      },
      200
    );
  });

  router.post('/inspect', async (c) => {
    const caseDef = resolveRequestedCase(c.req.query('caseId'));
    if (!caseDef) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested case was not found.' },
        404
      );
    }

    const ctx = deps.getContext();
    const userId = ctx.userId?.trim();
    if (!userId) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          message:
            'Sign in to Reddit to inspect forensic reports and save progress.',
        },
        401
      );
    }

    const parsed = await parseJsonBodySafe(() => c.req.json());
    if (!parsed.ok || typeof parsed.value !== 'object' || parsed.value === null) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Request body must be valid JSON with evidenceId.' },
        400
      );
    }

    const rawEvidenceId = (parsed.value as Record<string, unknown>).evidenceId;
    if (typeof rawEvidenceId !== 'string' || rawEvidenceId.trim().length === 0) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'evidenceId must be a non-empty string.' },
        400
      );
    }

    const evidenceId = rawEvidenceId.trim();
    const evidenceItem = caseDef.evidence.find((item) => item.id === evidenceId);
    if (!evidenceItem) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested evidence item was not found.' },
        404
      );
    }

    const currentState = await deps.store.getState(caseDef, userId);
    if (currentState.isLocked) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'CASE_LOCKED',
          message: 'This case investigation is locked and cannot be modified.',
        },
        409
      );
    }

    const recorded = await deps.store.recordEvidenceInspection(
      caseDef,
      userId,
      evidenceItem.id,
      getNow()
    );

    return c.json<InspectEvidenceResponse>(
      {
        caseId: caseDef.metadata.id,
        alreadyInspected: recorded.alreadyInspected,
        evidence: shapeInspectedEvidence(evidenceItem, recorded.inspectedAt),
        unlockedTimelineEvents: getTimelineEventsUnlockedByEvidence(
          caseDef,
          evidenceItem.id
        ),
        progress: toPlayerProgress(caseDef, recorded.state),
      },
      200
    );
  });

  router.post('/contradict', async (c) => {
    const caseDef = resolveRequestedCase(c.req.query('caseId'));
    if (!caseDef) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested case was not found.' },
        404
      );
    }

    const ctx = deps.getContext();
    const userId = ctx.userId?.trim();
    if (!userId) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          message: 'Sign in to Reddit to link contradictions on the board.',
        },
        401
      );
    }

    const parsed = await parseJsonBodySafe(() => c.req.json());
    if (!parsed.ok) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          message: 'Request body must be valid JSON with statementId and evidenceId.',
        },
        400
      );
    }

    const currentState = await deps.store.getState(caseDef, userId);
    const evaluation = evaluateContradictionPair(
      caseDef,
      currentState,
      parsed.value
    );

    if (!evaluation.ok) {
      return c.json<ApiErrorResponse>(
        { status: 'error', code: evaluation.code, message: evaluation.message },
        evaluation.httpStatus
      );
    }

    if (evaluation.matched) {
      const recorded = await deps.store.recordContradictionDiscovery(
        caseDef,
        userId,
        evaluation.contradictionId,
        getNow()
      );

      return c.json<ContradictionEvaluationResponse>(
        {
          caseId: caseDef.metadata.id,
          matched: true,
          alreadyDiscovered: recorded.alreadyDiscovered,
          contradictionId: evaluation.contradictionId,
          statementId: evaluation.statementId,
          evidenceId: evaluation.evidenceId,
          deductionSummary: evaluation.deductionSummary,
          confrontationResponse: evaluation.confrontationResponse,
          feedback: recorded.alreadyDiscovered
            ? 'Contradiction already recorded on your investigation board.'
            : evaluation.feedback,
          progress: toPlayerProgress(caseDef, recorded.state),
        },
        200
      );
    }

    const updatedState = await deps.store.incrementWrongLinkAttempts(
      caseDef,
      userId,
      getNow()
    );

    return c.json<ContradictionEvaluationResponse>(
      {
        caseId: caseDef.metadata.id,
        matched: false,
        alreadyDiscovered: false,
        contradictionId: null,
        statementId: evaluation.statementId,
        evidenceId: evaluation.evidenceId,
        deductionSummary: null,
        confrontationResponse: null,
        feedback: evaluation.feedback,
        progress: toPlayerProgress(caseDef, updatedState),
      },
      200
    );
  });

  return router;
};
