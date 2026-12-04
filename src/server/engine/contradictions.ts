import type { PlayerInvestigationState } from '../../shared/types/session';
import type { ServerCaseDefinition } from '../cases/types';

export type ContradictionErrorCode =
  | 'INVALID_PAYLOAD'
  | 'UNKNOWN_STATEMENT'
  | 'UNKNOWN_EVIDENCE'
  | 'EVIDENCE_NOT_INSPECTED'
  | 'CASE_LOCKED';

export type ContradictionEngineResult =
  | {
      ok: false;
      code: ContradictionErrorCode;
      httpStatus: 400 | 403 | 404 | 409;
      message: string;
    }
  | {
      ok: true;
      matched: true;
      alreadyDiscovered: boolean;
      contradictionId: string;
      statementId: string;
      evidenceId: string;
      deductionSummary: string;
      confrontationResponse: string;
      feedback: string;
    }
  | {
      ok: true;
      matched: false;
      alreadyDiscovered: false;
      contradictionId: null;
      statementId: string;
      evidenceId: string;
      deductionSummary: null;
      confrontationResponse: null;
      feedback: string;
    };

const normalizeNonEmptyId = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 64) {
    return null;
  }
  return trimmed;
};

/**
 * Evaluates a submitted (statementId, evidenceId) pair strictly server-side
 * against canonical contradiction rules without revealing hidden solutions on mismatch.
 */
export const evaluateContradictionPair = (
  caseDef: ServerCaseDefinition,
  state: PlayerInvestigationState,
  rawInput: unknown
): ContradictionEngineResult => {
  if (state.isLocked) {
    return {
      ok: false,
      code: 'CASE_LOCKED',
      httpStatus: 409,
      message: 'This case investigation is locked and cannot be modified.',
    };
  }

  if (typeof rawInput !== 'object' || rawInput === null) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: 'Request body must include statementId and evidenceId strings.',
    };
  }

  const record = rawInput as Record<string, unknown>;
  const statementId = normalizeNonEmptyId(record.statementId);
  const evidenceId = normalizeNonEmptyId(record.evidenceId);

  if (!statementId || !evidenceId) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: 'Both statementId and evidenceId must be non-empty strings.',
    };
  }

  const statementExists = caseDef.suspects.some((suspect) =>
    suspect.statements.some((stmt) => stmt.id === statementId)
  );
  if (!statementExists) {
    return {
      ok: false,
      code: 'UNKNOWN_STATEMENT',
      httpStatus: 404,
      message: 'The specified suspect statement does not exist in this case.',
    };
  }

  const evidenceExists = caseDef.evidence.some((item) => item.id === evidenceId);
  if (!evidenceExists) {
    return {
      ok: false,
      code: 'UNKNOWN_EVIDENCE',
      httpStatus: 404,
      message: 'The specified evidence item does not exist in this case.',
    };
  }

  if (!state.inspectedEvidenceIds.includes(evidenceId)) {
    return {
      ok: false,
      code: 'EVIDENCE_NOT_INSPECTED',
      httpStatus: 403,
      message:
        'You must inspect this evidence item before using it to challenge a statement.',
    };
  }

  const matchingRule = caseDef.solution.contradictions.find(
    (rule) =>
      rule.statementId === statementId && rule.evidenceId === evidenceId
  );

  if (!matchingRule) {
    return {
      ok: true,
      matched: false,
      alreadyDiscovered: false,
      contradictionId: null,
      statementId,
      evidenceId,
      deductionSummary: null,
      confrontationResponse: null,
      feedback:
        'No direct contradiction established. This evidence does not directly refute the selected statement.',
    };
  }

  const alreadyDiscovered = state.discoveredContradictionIds.includes(
    matchingRule.id
  );

  return {
    ok: true,
    matched: true,
    alreadyDiscovered,
    contradictionId: matchingRule.id,
    statementId,
    evidenceId,
    deductionSummary: matchingRule.deductionSummary,
    confrontationResponse: matchingRule.confrontationResponse,
    feedback: alreadyDiscovered
      ? 'Contradiction already recorded on your investigation board.'
      : 'Contradiction verified and linked on your investigation board.',
  };
};
