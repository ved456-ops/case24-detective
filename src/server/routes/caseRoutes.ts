import { Hono } from 'hono';
import type { ApiErrorResponse } from '../../shared/types/health';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  FinalVerdictResult,
  HintsStatusResponse,
  InspectEvidenceResponse,
  LeaderboardResponse,
  ProgressResponse,
  RequestHintResponse,
  SubmitAccusationResponse,
} from '../../shared/types/session';
import {
  DEFAULT_CASE_ID,
  getCaseById,
} from '../cases/registry.ts';
import type { ServerCaseDefinition } from '../cases/types';
import {
  buildFinalVerdictResult,
  validateFinalAccusation,
} from '../engine/accusation.ts';
import { evaluateContradictionPair } from '../engine/contradictions.ts';
import {
  getSequentialHintSnapshot,
  resolveProgressiveHintRequest,
  shapeRevealedHint,
} from '../engine/hints.ts';
import {
  formatPublicDetectiveName,
  parseLeaderboardPagination,
} from '../engine/leaderboard.ts';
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
  getCurrentUsername?: () => Promise<string | undefined>;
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

const parseOptionalJsonBodySafe = async (
  readText: () => Promise<string>
): Promise<{ ok: true; value: unknown } | { ok: false }> => {
  try {
    const text = await readText();
    if (text.trim().length === 0) {
      return { ok: true, value: {} };
    }
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
};

export const createCaseRouter = (deps: CaseRoutesDeps) => {
  const router = new Hono();
  const getNow = deps.now ?? (() => new Date().toISOString());

  // Prevent Reddit mobile/desktop WebViews from caching live investigation state.
  router.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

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
          finalVerdict: null,
        },
        200
      );
    }

    let state;
    try {
      state = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to load your investigation progress right now. Please try again.',
        },
        500
      );
    }

    let finalVerdict: FinalVerdictResult | null = null;
    if (state.isLocked) {
      let storedSubmission;
      try {
        storedSubmission = await deps.store.getSubmission(caseDef, userId);
      } catch {
        return c.json<ApiErrorResponse>(
          {
            status: 'error',
            code: 'STORAGE_ERROR',
            message:
              'Unable to load your saved verdict right now. Please try again.',
          },
          500
        );
      }
      if (storedSubmission) {
        const builtVerdict = buildFinalVerdictResult(
          caseDef,
          {
            suspectId: storedSubmission.suspectId,
            evidenceIds: storedSubmission.evidenceIds,
          },
          {
            inspectedEvidenceIds: storedSubmission.inspectedEvidenceIds,
            discoveredContradictionIds:
              storedSubmission.discoveredContradictionIds,
            revealedHintIds: storedSubmission.revealedHintIds,
            wrongLinkAttempts: storedSubmission.wrongLinkAttempts,
          },
          storedSubmission.submittedAt
        );
        try {
          const lbPos = await deps.store.getPlayerLeaderboardEntry(
            caseDef,
            userId
          );
          finalVerdict = {
            ...builtVerdict,
            rank: lbPos.entry?.rank ?? null,
            totalRankedPlayers: lbPos.totalPlayers,
          };
        } catch {
          finalVerdict = {
            ...builtVerdict,
            rank: null,
          };
        }
      }
    }

    return c.json<CurrentCaseResponse>(
      {
        isAuthenticated: true,
        caseData: sanitizeCaseForPlayer(caseDef, state),
        progress: toPlayerProgress(caseDef, state),
        finalVerdict,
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

    let state;
    try {
      state = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to load investigation progress right now. Please try again.',
        },
        500
      );
    }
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

    let currentState;
    try {
      currentState = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to verify investigation state right now. Please try again.',
        },
        500
      );
    }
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

    let recorded;
    try {
      recorded = await deps.store.recordEvidenceInspection(
        caseDef,
        userId,
        evidenceItem.id,
        getNow()
      );
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to save forensic inspection progress right now. Please try again.',
        },
        500
      );
    }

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

    let currentState;
    try {
      currentState = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to read investigation state right now. Please try again.',
        },
        500
      );
    }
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
      let recorded;
      try {
        recorded = await deps.store.recordContradictionDiscovery(
          caseDef,
          userId,
          evaluation.contradictionId,
          getNow()
        );
      } catch {
        return c.json<ApiErrorResponse>(
          {
            status: 'error',
            code: 'STORAGE_ERROR',
            message:
              'Unable to save contradiction progress right now. Please try again.',
          },
          500
        );
      }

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

    let updatedState;
    try {
      updatedState = await deps.store.incrementWrongLinkAttempts(
        caseDef,
        userId,
        getNow()
      );
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to record board attempt right now. Please try again.',
        },
        500
      );
    }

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

  router.get('/hints', async (c) => {
    const caseDef = resolveRequestedCase(c.req.query('caseId'));
    if (!caseDef) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested case was not found.' },
        404
      );
    }

    const ctx = deps.getContext();
    const userId = ctx.userId?.trim();
    const hintPenaltyPoints = caseDef.solution.scoringRules.hintPenaltyPoints;

    if (!userId) {
      const guestSnapshot = getSequentialHintSnapshot(caseDef, null);
      return c.json<HintsStatusResponse>(
        {
          isAuthenticated: false,
          caseId: caseDef.metadata.id,
          currentLevel: guestSnapshot.currentLevel,
          maxHints: guestSnapshot.maxHints,
          nextLevel: guestSnapshot.nextLevel,
          allHintsUnlocked: guestSnapshot.allHintsUnlocked,
          hintPenaltyPoints,
          revealedHints: guestSnapshot.revealedHints,
          progress: null,
        },
        200
      );
    }

    let state;
    try {
      state = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to load hint progress right now. Please try again.',
        },
        500
      );
    }

    const snapshot = getSequentialHintSnapshot(caseDef, state);
    return c.json<HintsStatusResponse>(
      {
        isAuthenticated: true,
        caseId: caseDef.metadata.id,
        currentLevel: snapshot.currentLevel,
        maxHints: snapshot.maxHints,
        nextLevel: snapshot.nextLevel,
        allHintsUnlocked: snapshot.allHintsUnlocked,
        hintPenaltyPoints,
        revealedHints: snapshot.revealedHints,
        progress: toPlayerProgress(caseDef, state),
      },
      200
    );
  });

  router.post('/hint', async (c) => {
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
          message: 'Sign in to Reddit to unlock progressive detective hints.',
        },
        401
      );
    }

    const parsed = await parseOptionalJsonBodySafe(() => c.req.text());
    if (!parsed.ok) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Request body must be valid JSON.',
        },
        400
      );
    }

    let currentState;
    try {
      currentState = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to read hint progress right now. Please try again.',
        },
        500
      );
    }

    const resolution = resolveProgressiveHintRequest(
      caseDef,
      currentState,
      parsed.value
    );
    if (!resolution.ok) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: resolution.code,
          message: resolution.message,
        },
        resolution.httpStatus
      );
    }

    const hintPenaltyPoints = caseDef.solution.scoringRules.hintPenaltyPoints;

    if (resolution.alreadyUnlocked) {
      const snapshot = getSequentialHintSnapshot(caseDef, currentState);
      const revealedAt =
        currentState.revealedHintTimestamps[resolution.hint.id] ?? '';
      return c.json<RequestHintResponse>(
        {
          caseId: caseDef.metadata.id,
          alreadyUnlocked: true,
          hint: shapeRevealedHint(resolution.hint, revealedAt),
          currentLevel: snapshot.currentLevel,
          maxHints: snapshot.maxHints,
          nextLevel: snapshot.nextLevel,
          allHintsUnlocked: snapshot.allHintsUnlocked,
          hintPenaltyPoints,
          progress: toPlayerProgress(caseDef, currentState),
        },
        200
      );
    }

    let recorded;
    try {
      recorded = await deps.store.recordHintReveal(
        caseDef,
        userId,
        resolution.hint.id,
        getNow()
      );
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to save hint progress right now. Please try again.',
        },
        500
      );
    }

    const updatedSnapshot = getSequentialHintSnapshot(caseDef, recorded.state);
    return c.json<RequestHintResponse>(
      {
        caseId: caseDef.metadata.id,
        alreadyUnlocked: recorded.alreadyRevealed,
        hint: shapeRevealedHint(resolution.hint, recorded.revealedAt),
        currentLevel: updatedSnapshot.currentLevel,
        maxHints: updatedSnapshot.maxHints,
        nextLevel: updatedSnapshot.nextLevel,
        allHintsUnlocked: updatedSnapshot.allHintsUnlocked,
        hintPenaltyPoints,
        progress: toPlayerProgress(caseDef, recorded.state),
      },
      200
    );
  });

  router.post('/accuse', async (c) => {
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
          message: 'Sign in to Reddit to submit your final accusation.',
        },
        401
      );
    }

    const parsed = await parseJsonBodySafe(() => c.req.json());
    if (!parsed.ok) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'INVALID_PAYLOAD',
          message:
            'Request body must be valid JSON with suspectId and two evidenceIds.',
        },
        400
      );
    }

    let currentState;
    try {
      currentState = await deps.store.getState(caseDef, userId);
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to read investigation progress right now. Please try again.',
        },
        500
      );
    }
    const validation = validateFinalAccusation(
      caseDef,
      currentState,
      parsed.value
    );
    if (!validation.ok) {
      return c.json<ApiErrorResponse>(
        { status: 'error', code: validation.code, message: validation.message },
        validation.httpStatus
      );
    }

    const nowIso = getNow();
    let lockAcquired;
    try {
      lockAcquired = await deps.store.tryAcquireAccusationLock(
        caseDef,
        userId,
        nowIso
      );
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to lock your final accusation right now. Please try again.',
        },
        500
      );
    }
    if (!lockAcquired) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'CASE_LOCKED',
          message:
            'You have already submitted your final accusation for this case.',
        },
        409
      );
    }

    const verdict = buildFinalVerdictResult(
      caseDef,
      validation.submission,
      {
        inspectedEvidenceIds: currentState.inspectedEvidenceIds,
        discoveredContradictionIds: currentState.discoveredContradictionIds,
        revealedHintIds: currentState.revealedHintIds,
        wrongLinkAttempts: currentState.wrongLinkAttempts,
      },
      nowIso
    );

    try {
      await deps.store.recordAccusationSubmission(
        caseDef,
        userId,
        validation.submission,
        currentState,
        verdict.score,
        nowIso
      );
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to save your final accusation verdict right now. Please try again.',
        },
        500
      );
    }

    let resolvedUsername: string | undefined;
    if (deps.getCurrentUsername) {
      try {
        resolvedUsername = await deps.getCurrentUsername();
      } catch {
        resolvedUsername = undefined;
      }
    }
    const displayName = formatPublicDetectiveName(resolvedUsername);

    let rank: number | null;
    let totalRankedPlayers: number | undefined;
    try {
      const lbRecorded = await deps.store.recordLeaderboardEntry(
        caseDef,
        userId,
        {
          displayName,
          totalScore: verdict.score.totalScore,
          grade: verdict.score.grade,
          verdict: verdict.score.verdict,
          completedAt: nowIso,
        }
      );
      rank = lbRecorded.rank;
      totalRankedPlayers = lbRecorded.totalPlayers;
    } catch {
      rank = null;
    }

    let lockedState;
    try {
      lockedState = await deps.store.getState(caseDef, userId);
    } catch {
      lockedState = {
        ...currentState,
        updatedAt: nowIso,
        isLocked: true,
      };
    }
    return c.json<SubmitAccusationResponse>(
      {
        caseId: caseDef.metadata.id,
        verdict: {
          ...verdict,
          rank,
          ...(totalRankedPlayers !== undefined ? { totalRankedPlayers } : {}),
        },
        progress: toPlayerProgress(caseDef, lockedState),
      },
      200
    );
  });

  router.get('/leaderboard', async (c) => {
    const caseDef = resolveRequestedCase(c.req.query('caseId'));
    if (!caseDef) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Requested case was not found.' },
        404
      );
    }

    const pagination = parseLeaderboardPagination(
      c.req.query('offset'),
      c.req.query('limit')
    );
    if (!pagination.ok) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'INVALID_PAGINATION',
          message: pagination.message,
        },
        400
      );
    }

    const ctx = deps.getContext();
    const userId = ctx.userId?.trim() || undefined;

    try {
      const page = await deps.store.getLeaderboardPage(caseDef, {
        offset: pagination.offset,
        limit: pagination.limit,
        currentUserId: userId,
      });

      return c.json<LeaderboardResponse>(
        {
          isAuthenticated: Boolean(userId),
          caseId: caseDef.metadata.id,
          totalPlayers: page.totalPlayers,
          offset: pagination.offset,
          limit: pagination.limit,
          hasMore: page.hasMore,
          entries: page.entries,
          currentPlayer: userId ? page.currentPlayer : null,
        },
        200
      );
    } catch {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          code: 'STORAGE_ERROR',
          message:
            'Unable to load the detective leaderboard right now. Please try again.',
        },
        500
      );
    }
  });

  return router;
};
