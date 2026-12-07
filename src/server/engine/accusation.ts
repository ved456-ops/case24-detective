import type { PublicTimelineEvent } from '../../shared/types/case';
import type {
  AccusationSubmission,
  FinalVerdictResult,
  PlayerInvestigationState,
  PublicCaseReveal,
  PublicContradictionReveal,
  PublicInnocentClearance,
} from '../../shared/types/session';
import type { ServerCaseDefinition } from '../cases/types';
import {
  calculateDetectiveScore,
  validateAccusationSubmission,
  type ScoringSessionMetrics,
} from './scoring.ts';

export type AccusationErrorCode =
  | 'CASE_LOCKED'
  | 'INVALID_PAYLOAD'
  | 'UNKNOWN_SUSPECT'
  | 'UNKNOWN_EVIDENCE'
  | 'EVIDENCE_NOT_INSPECTED';

export type FinalAccusationValidationResult =
  | { ok: true; submission: AccusationSubmission }
  | {
      ok: false;
      code: AccusationErrorCode;
      httpStatus: 400 | 403 | 404 | 409;
      message: string;
    };

/**
 * Validates a final accusation strictly server-side:
 * - Rejects locked cases (409 CASE_LOCKED)
 * - Extracts only suspectId + 2 distinct evidenceIds (ignores any client-forged score/culprit fields)
 * - Verifies suspect & evidence exist in canonical case definition
 * - Enforces that BOTH submitted supporting exhibits were actually inspected by the player (403 EVIDENCE_NOT_INSPECTED)
 */
export const validateFinalAccusation = (
  caseDef: ServerCaseDefinition,
  state: PlayerInvestigationState,
  rawInput: unknown
): FinalAccusationValidationResult => {
  if (state.isLocked) {
    return {
      ok: false,
      code: 'CASE_LOCKED',
      httpStatus: 409,
      message: 'You have already submitted your final accusation for this case.',
    };
  }

  if (typeof rawInput !== 'object' || rawInput === null) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: 'Accusation must include suspectId and two distinct evidenceIds.',
    };
  }

  const record = rawInput as Record<string, unknown>;
  const rawSuspectId =
    typeof record.suspectId === 'string' ? record.suspectId.trim() : '';
  if (!rawSuspectId) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: 'A suspect must be selected before submitting an accusation.',
    };
  }

  const validSuspectIds = new Set(caseDef.suspects.map((s) => s.id));
  if (!validSuspectIds.has(rawSuspectId)) {
    return {
      ok: false,
      code: 'UNKNOWN_SUSPECT',
      httpStatus: 404,
      message: 'Selected suspect does not exist in this case.',
    };
  }

  if (!Array.isArray(record.evidenceIds) || record.evidenceIds.length !== 2) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: 'Exactly two supporting evidence items must be selected.',
    };
  }

  const first =
    typeof record.evidenceIds[0] === 'string'
      ? record.evidenceIds[0].trim()
      : '';
  const second =
    typeof record.evidenceIds[1] === 'string'
      ? record.evidenceIds[1].trim()
      : '';

  if (!first || !second || first === second) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: 'Supporting evidence items must be two distinct valid IDs.',
    };
  }

  const validEvidenceIds = new Set(caseDef.evidence.map((e) => e.id));
  if (!validEvidenceIds.has(first) || !validEvidenceIds.has(second)) {
    return {
      ok: false,
      code: 'UNKNOWN_EVIDENCE',
      httpStatus: 404,
      message: 'One or more selected supporting evidence IDs do not exist.',
    };
  }

  const baseCheck = validateAccusationSubmission(caseDef, {
    suspectId: rawSuspectId,
    evidenceIds: [first, second],
  });
  if (!baseCheck.ok) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      httpStatus: 400,
      message: baseCheck.message,
    };
  }

  const inspectedSet = new Set(state.inspectedEvidenceIds);
  const uninspected = baseCheck.submission.evidenceIds.filter(
    (id) => !inspectedSet.has(id)
  );
  if (uninspected.length > 0) {
    return {
      ok: false,
      code: 'EVIDENCE_NOT_INSPECTED',
      httpStatus: 403,
      message:
        'You must inspect both selected supporting evidence exhibits before submitting your final accusation.',
    };
  }

  return {
    ok: true,
    submission: baseCheck.submission,
  };
};

/**
 * Generates the complete canonical Case Reveal strictly from trusted server-side
 * case data. Must only be invoked after a player's final accusation is locked.
 */
export const buildPublicCaseReveal = (
  caseDef: ServerCaseDefinition,
  discoveredContradictionIds: readonly string[]
): PublicCaseReveal => {
  const discoveredSet = new Set(discoveredContradictionIds);
  const evidenceById = new Map(caseDef.evidence.map((item) => [item.id, item]));
  const suspectById = new Map(caseDef.suspects.map((s) => [s.id, s]));
  const statementById = new Map<string, string>();
  for (const suspect of caseDef.suspects) {
    for (const stmt of suspect.statements) {
      statementById.set(stmt.id, stmt.text);
    }
  }

  const completeTimeline: PublicTimelineEvent[] = caseDef.timeline.map(
    (event) => ({
      id: event.id,
      timestamp: event.timestamp,
      actor: event.actor,
      summary: event.summary,
      sourceEvidenceCode: event.sourceEvidenceCode,
    })
  );

  const contradictionExposures: PublicContradictionReveal[] =
    caseDef.solution.contradictions.map((rule) => {
      const suspect = suspectById.get(rule.suspectId);
      const evidence = evidenceById.get(rule.evidenceId);
      return {
        id: rule.id,
        statementId: rule.statementId,
        suspectId: rule.suspectId,
        suspectName: suspect?.name ?? rule.suspectId,
        statementText: statementById.get(rule.statementId) ?? '',
        evidenceId: rule.evidenceId,
        evidenceCode: evidence?.code ?? rule.evidenceId,
        evidenceTitle: evidence?.title ?? rule.evidenceId,
        deductionSummary: rule.deductionSummary,
        confrontationResponse: rule.confrontationResponse,
        discoveredByPlayer: discoveredSet.has(rule.id),
      };
    });

  const innocenceClearances: PublicInnocentClearance[] =
    caseDef.solution.reveal.innocenceClearances.map((clearance) => ({
      suspectId: clearance.suspectId,
      suspectName: clearance.suspectName,
      summary: clearance.summary,
      clearingEvidenceIds: [...clearance.clearingEvidenceIds],
      clearingEvidenceCodes: clearance.clearingEvidenceIds.map(
        (id) => evidenceById.get(id)?.code ?? id
      ),
    }));

  return {
    actualSuspectId: caseDef.solution.reveal.culpritId,
    culpritName: caseDef.solution.reveal.culpritName,
    primaryMotive: caseDef.solution.reveal.primaryMotive,
    secondaryResentment: caseDef.solution.reveal.secondaryResentment,
    crimeReconstruction: [...caseDef.solution.reveal.crimeReconstruction],
    epilogue: caseDef.solution.reveal.epilogue,
    completeTimeline,
    contradictionExposures,
    innocenceClearances,
  };
};

/**
 * Computes the authoritative FinalVerdictResult (score + grade + full Case Reveal)
 * strictly from server-side canonical data and server-recorded session metrics.
 */
export const buildFinalVerdictResult = (
  caseDef: ServerCaseDefinition,
  submission: AccusationSubmission,
  metrics: ScoringSessionMetrics,
  submittedAt: string
): FinalVerdictResult => {
  const score = calculateDetectiveScore(caseDef, submission, metrics);
  const reveal = buildPublicCaseReveal(
    caseDef,
    metrics.discoveredContradictionIds
  );

  const accusedSuspect = caseDef.suspects.find(
    (s) => s.id === submission.suspectId
  );
  const evidenceById = new Map(caseDef.evidence.map((e) => [e.id, e]));
  const firstCode =
    evidenceById.get(submission.evidenceIds[0])?.code ??
    submission.evidenceIds[0];
  const secondCode =
    evidenceById.get(submission.evidenceIds[1])?.code ??
    submission.evidenceIds[1];

  return {
    caseId: caseDef.metadata.id,
    submittedAt,
    submission: {
      suspectId: submission.suspectId,
      evidenceIds: [submission.evidenceIds[0], submission.evidenceIds[1]],
    },
    accusedSuspectName: accusedSuspect?.name ?? submission.suspectId,
    selectedEvidenceCodes: [firstCode, secondCode],
    isCorrect: score.verdict === 'SOLVED',
    score,
    reveal,
  };
};
