import type { PublicRevealedHint } from '../../shared/types/case';
import type { PlayerInvestigationState } from '../../shared/types/session';
import type { ProgressiveHint, ServerCaseDefinition } from '../cases/types';

export type HintEngineErrorCode =
  | 'CASE_LOCKED'
  | 'INVALID_PAYLOAD'
  | 'INVALID_HINT_LEVEL'
  | 'HINT_SEQUENCE_ERROR'
  | 'ALL_HINTS_UNLOCKED';

export type HintResolutionResult =
  | {
      ok: true;
      hint: ProgressiveHint;
      alreadyUnlocked: boolean;
    }
  | {
      ok: false;
      httpStatus: 400 | 409;
      code: HintEngineErrorCode;
      message: string;
    };

export const getHintLevelLabel = (order: number): string => {
  switch (order) {
    case 1:
      return 'Gentle Nudge';
    case 2:
      return 'Investigative Direction';
    case 3:
      return 'Strong Clue';
    default:
      return `Level ${order}`;
  }
};

export const getOrderedCaseHints = (
  caseDef: ServerCaseDefinition
): readonly ProgressiveHint[] =>
  [...caseDef.solution.hints].sort((a, b) => a.order - b.order);

export const shapeRevealedHint = (
  hint: ProgressiveHint,
  revealedAt: string
): PublicRevealedHint => ({
  id: hint.id,
  order: hint.order,
  levelLabel: getHintLevelLabel(hint.order),
  title: hint.title,
  text: hint.text,
  revealedAt,
});

/**
 * Computes contiguous sequential hint progress for a player.
 * A player cannot hold Level N without Levels 1..N-1; any out-of-order stale
 * record is ignored so future hints are never leaked prematurely.
 */
export const getSequentialHintSnapshot = (
  caseDef: ServerCaseDefinition,
  state?: PlayerInvestigationState | null
): {
  revealedHints: readonly PublicRevealedHint[];
  currentLevel: number;
  maxHints: number;
  nextLevel: number | null;
  allHintsUnlocked: boolean;
} => {
  const orderedHints = getOrderedCaseHints(caseDef);
  const maxHints = orderedHints.length;

  if (!state) {
    return {
      revealedHints: [],
      currentLevel: 0,
      maxHints,
      nextLevel: maxHints > 0 ? 1 : null,
      allHintsUnlocked: maxHints === 0,
    };
  }

  const revealedSet = new Set(state.revealedHintIds);
  const revealedHints: PublicRevealedHint[] = [];

  for (const hint of orderedHints) {
    if (!revealedSet.has(hint.id)) {
      break;
    }
    revealedHints.push(
      shapeRevealedHint(hint, state.revealedHintTimestamps[hint.id] ?? '')
    );
  }

  const currentLevel = revealedHints.length;
  const allHintsUnlocked = currentLevel >= maxHints;
  const nextLevel = allHintsUnlocked ? null : currentLevel + 1;

  return {
    revealedHints,
    currentLevel,
    maxHints,
    nextLevel,
    allHintsUnlocked,
  };
};

/**
 * Validates a hint unlock request against sequential delivery rules:
 * - Rejects locked investigations (409 CASE_LOCKED).
 * - Rejects malformed bodies or unknown hint levels/IDs (400).
 * - Rejects any attempt to skip ahead to a future level (400 HINT_SEQUENCE_ERROR).
 * - Handles repeated requests for an already-unlocked level idempotently
 *   (alreadyUnlocked: true) without unlocking the next level or adding penalties.
 * - When no level/hintId is specified, selects the next sequential level or
 *   returns 409 ALL_HINTS_UNLOCKED if all hints are already revealed.
 */
export const resolveProgressiveHintRequest = (
  caseDef: ServerCaseDefinition,
  state: PlayerInvestigationState,
  rawBody: unknown
): HintResolutionResult => {
  if (state.isLocked) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'CASE_LOCKED',
      message:
        'This case investigation is locked and additional hints cannot be unlocked.',
    };
  }

  if (
    rawBody !== undefined &&
    (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody))
  ) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_PAYLOAD',
      message: 'Hint request body must be a JSON object.',
    };
  }

  const body = (rawBody ?? {}) as Record<string, unknown>;
  const orderedHints = getOrderedCaseHints(caseDef);
  const maxHints = orderedHints.length;
  const snapshot = getSequentialHintSnapshot(caseDef, state);

  const hasLevel = body.level !== undefined;
  const hasHintId = body.hintId !== undefined;

  let requestedLevel: number | null = null;

  if (hasLevel) {
    const rawLevel = body.level;
    if (
      typeof rawLevel !== 'number' ||
      !Number.isInteger(rawLevel) ||
      rawLevel < 1 ||
      rawLevel > maxHints
    ) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_HINT_LEVEL',
        message: `Requested hint level must be an integer between 1 and ${maxHints}.`,
      };
    }
    requestedLevel = rawLevel;
  }

  if (hasHintId) {
    const rawHintId = body.hintId;
    if (typeof rawHintId !== 'string' || rawHintId.trim().length === 0) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_PAYLOAD',
        message: 'hintId must be a non-empty string when provided.',
      };
    }
    const matchedById = orderedHints.find(
      (item) => item.id === rawHintId.trim()
    );
    if (!matchedById) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_HINT_LEVEL',
        message: 'Requested hint does not exist for this case.',
      };
    }
    if (requestedLevel !== null && matchedById.order !== requestedLevel) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_PAYLOAD',
        message: 'Requested hintId does not match the specified hint level.',
      };
    }
    requestedLevel = matchedById.order;
  }

  // Case 1: Caller explicitly requested a level or hintId
  if (requestedLevel !== null) {
    const targetHint = orderedHints[requestedLevel - 1];
    if (!targetHint) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_HINT_LEVEL',
        message: `Requested hint level must be between 1 and ${maxHints}.`,
      };
    }

    // Repeated request for an already-unlocked level -> idempotent return
    if (requestedLevel <= snapshot.currentLevel) {
      return {
        ok: true,
        hint: targetHint,
        alreadyUnlocked: true,
      };
    }

    // Attempt to skip ahead past the next sequential level -> strictly blocked
    const expectedNext = snapshot.currentLevel + 1;
    if (requestedLevel > expectedNext) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'HINT_SEQUENCE_ERROR',
        message: `Hints must be unlocked sequentially. Unlock Level ${expectedNext} before requesting Level ${requestedLevel}.`,
      };
    }

    return {
      ok: true,
      hint: targetHint,
      alreadyUnlocked: false,
    };
  }

  // Case 2: No specific level requested -> unlock next sequential hint
  if (snapshot.allHintsUnlocked || snapshot.nextLevel === null) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'ALL_HINTS_UNLOCKED',
      message: `All ${maxHints} progressive hints have already been unlocked for this case.`,
    };
  }

  const nextHint = orderedHints[snapshot.nextLevel - 1];
  if (!nextHint) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'ALL_HINTS_UNLOCKED',
      message: `All ${maxHints} progressive hints have already been unlocked for this case.`,
    };
  }

  return {
    ok: true,
    hint: nextHint,
    alreadyUnlocked: false,
  };
};
