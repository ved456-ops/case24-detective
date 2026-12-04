import type {
  AccusationSubmission,
  DetectiveGrade,
  ScoreBreakdown,
  SupportingEvidenceTier,
} from '../../shared/types/session';
import type { ServerCaseDefinition } from '../cases/types';

export type ScoringSessionMetrics = {
  inspectedEvidenceIds: readonly string[];
  discoveredContradictionIds: readonly string[];
  revealedHintIds: readonly string[];
  wrongLinkAttempts: number;
};

export type AccusationValidationResult =
  | { ok: true; submission: AccusationSubmission }
  | { ok: false; message: string };

export const validateAccusationSubmission = (
  caseDef: ServerCaseDefinition,
  rawSubmission: unknown
): AccusationValidationResult => {
  if (typeof rawSubmission !== 'object' || rawSubmission === null) {
    return {
      ok: false,
      message: 'Accusation must include suspectId and two distinct evidenceIds.',
    };
  }

  const record = rawSubmission as Record<string, unknown>;
  const suspectId =
    typeof record.suspectId === 'string' ? record.suspectId.trim() : '';
  const evidenceIdsRaw = record.evidenceIds;

  const validSuspectIds = new Set(caseDef.suspects.map((s) => s.id));
  if (!validSuspectIds.has(suspectId)) {
    return { ok: false, message: 'Selected suspect does not exist in this case.' };
  }

  if (!Array.isArray(evidenceIdsRaw) || evidenceIdsRaw.length !== 2) {
    return {
      ok: false,
      message: 'Exactly two supporting evidence items must be selected.',
    };
  }

  const first =
    typeof evidenceIdsRaw[0] === 'string' ? evidenceIdsRaw[0].trim() : '';
  const second =
    typeof evidenceIdsRaw[1] === 'string' ? evidenceIdsRaw[1].trim() : '';

  if (!first || !second || first === second) {
    return {
      ok: false,
      message: 'Supporting evidence items must be two distinct valid IDs.',
    };
  }

  const validEvidenceIds = new Set(caseDef.evidence.map((e) => e.id));
  if (!validEvidenceIds.has(first) || !validEvidenceIds.has(second)) {
    return {
      ok: false,
      message: 'One or more selected supporting evidence IDs do not exist.',
    };
  }

  return {
    ok: true,
    submission: {
      suspectId,
      evidenceIds: [first, second],
    },
  };
};

const evaluateSupportingEvidence = (
  caseDef: ServerCaseDefinition,
  isCorrectCulprit: boolean,
  evidenceIds: readonly [string, string]
): { points: number; tier: SupportingEvidenceTier; reasoning: string } => {
  const { scoringRules, supportingEvidenceRules } = caseDef.solution;

  if (!isCorrectCulprit) {
    return {
      points: 0,
      tier: 'INVALID_CULPRIT',
      reasoning:
        'Supporting evidence awards 0 points when accusing an innocent suspect.',
    };
  }

  const validEvidenceSet = new Set(caseDef.evidence.map((e) => e.id));
  const uniqueSelected = Array.from(
    new Set(evidenceIds.map((id) => id.trim()).filter((id) => validEvidenceSet.has(id)))
  );

  const hasAnchor = uniqueSelected.includes(
    supportingEvidenceRules.anchorEvidenceId
  );
  const corroborationSet = new Set(
    supportingEvidenceRules.corroborationEvidenceIds
  );
  const corroborationCount = uniqueSelected.filter((id) =>
    corroborationSet.has(id)
  ).length;

  // Full Proof (250/250): Anchor physical proof (E4) + route (E2) or method (E3)
  if (hasAnchor && corroborationCount >= 1) {
    return {
      points: scoringRules.supportingFullProofPoints,
      tier: 'FULL_PROOF',
      reasoning:
        'Full conviction: pairs direct person-specific physical proof (E4) with route or vault-bypass corroboration (E2 or E3).',
    };
  }

  // Circumstantial Partial (125/250): Route + Method (E2 + E3) without E4
  if (!hasAnchor && corroborationCount >= 2) {
    return {
      points: scoringRules.supportingPartialProofPoints,
      tier: 'CIRCUMSTANTIAL_PARTIAL',
      reasoning:
        'Partial proof: establishes the rear route (E2) and vault-bypass method (E3), but omits direct person-specific forensic proof (E4).',
    };
  }

  // Physical Partial (125/250): E4 + a context/clearance file (E1, E5, or E6)
  if (hasAnchor && corroborationCount === 0) {
    return {
      points: scoringRules.supportingPartialProofPoints,
      tier: 'PHYSICAL_PARTIAL',
      reasoning:
        'Partial proof: establishes direct physical contact (E4), but omits route (E2) or vault-bypass mechanism (E3) corroboration.',
    };
  }

  // Weak Circumstantial (75/250): Single E2 or E3 + context file
  if (!hasAnchor && corroborationCount === 1) {
    return {
      points: scoringRules.supportingWeakCircumstantialPoints,
      tier: 'WEAK_CIRCUMSTANTIAL',
      reasoning:
        'Weak circumstantial proof: selects only one route/method clue without direct forensic proof (E4).',
    };
  }

  // Zero incriminating evidence (e.g. two clearance/context files)
  return {
    points: 0,
    tier: 'NONE',
    reasoning:
      'No direct incriminating case: selected files establish clearances or background context without proving the culprit’s act.',
  };
};

export const computeDetectiveGrade = (
  totalScore: number,
  thresholds: { S: number; A: number; B: number }
): DetectiveGrade => {
  if (totalScore >= thresholds.S) {
    return 'S';
  }
  if (totalScore >= thresholds.A) {
    return 'A';
  }
  if (totalScore >= thresholds.B) {
    return 'B';
  }
  return 'C';
};

/**
 * Server-authoritative 1,000-point scoring engine matching Case #01 canonical dossier
 * and locked scoring specifications. Deduplicates all ID lists so duplicate submissions
 * can never earn duplicate points.
 */
export const calculateDetectiveScore = (
  caseDef: ServerCaseDefinition,
  submission: AccusationSubmission,
  metrics: ScoringSessionMetrics
): ScoreBreakdown => {
  const { solution } = caseDef;
  const { scoringRules } = solution;

  // A. Culprit Identification (0 or 500)
  const isCorrectCulprit = submission.suspectId.trim() === solution.culpritId;
  const culpritPoints = isCorrectCulprit ? scoringRules.culpritPoints : 0;

  // B. Supporting Evidence Accuracy (0, 75, 125, or 250)
  const supporting = evaluateSupportingEvidence(
    caseDef,
    isCorrectCulprit,
    submission.evidenceIds
  );

  // C. Contradictions Exposed (50 per unique valid canonical contradiction, max 150)
  const validContradictionIds = new Set(
    solution.contradictions.map((rule) => rule.id)
  );
  const uniqueValidContradictions = new Set(
    metrics.discoveredContradictionIds.filter((id) =>
      validContradictionIds.has(id)
    )
  );
  const discoveredCount = uniqueValidContradictions.size;
  const contradictionPoints = Math.min(
    scoringRules.contradictionMaxPoints,
    discoveredCount * scoringRules.pointsPerContradiction
  );

  // D. Thoroughness & Precision (50 coverage + 50 precision = 100 max)
  const validEvidenceIds = new Set(caseDef.evidence.map((e) => e.id));
  const uniqueValidInspected = new Set(
    metrics.inspectedEvidenceIds.filter((id) => validEvidenceIds.has(id))
  );
  const inspectedCount = uniqueValidInspected.size;
  const totalEvidenceCount = caseDef.evidence.length;
  const evidenceCoveragePoints =
    totalEvidenceCount > 0
      ? Math.round(
          (inspectedCount / totalEvidenceCount) *
            scoringRules.evidenceCoverageMaxPoints
        )
      : 0;

  const validHintIds = new Set(solution.hints.map((h) => h.id));
  const uniqueValidHints = new Set(
    metrics.revealedHintIds.filter((id) => validHintIds.has(id))
  );
  const hintsUsed = uniqueValidHints.size;
  const hintPenalty = hintsUsed * scoringRules.hintPenaltyPoints;

  const wrongLinkAttempts = Number.isFinite(metrics.wrongLinkAttempts)
    ? Math.max(0, Math.floor(metrics.wrongLinkAttempts))
    : 0;
  const wrongLinkPenalty =
    wrongLinkAttempts * scoringRules.wrongLinkPenaltyPoints;

  const precisionPoints = Math.max(
    0,
    scoringRules.precisionMaxPoints - hintPenalty - wrongLinkPenalty
  );
  const thoroughnessAndPrecisionPoints =
    evidenceCoveragePoints + precisionPoints;

  const totalScore =
    culpritPoints +
    supporting.points +
    contradictionPoints +
    thoroughnessAndPrecisionPoints;

  const grade = computeDetectiveGrade(
    totalScore,
    scoringRules.gradeThresholds
  );

  return {
    verdict: isCorrectCulprit ? 'SOLVED' : 'UNSOLVED',
    grade,
    totalScore,
    maxPossibleScore: scoringRules.maxTotalScore,
    components: {
      culpritIdentification: {
        points: culpritPoints,
        maxPoints: scoringRules.culpritPoints,
        correct: isCorrectCulprit,
      },
      supportingEvidence: {
        points: supporting.points,
        maxPoints: scoringRules.supportingEvidenceMaxPoints,
        tier: supporting.tier,
        reasoning: supporting.reasoning,
      },
      contradictionsExposed: {
        points: contradictionPoints,
        maxPoints: scoringRules.contradictionMaxPoints,
        discoveredCount,
        totalCount: solution.contradictions.length,
      },
      thoroughnessAndPrecision: {
        points: thoroughnessAndPrecisionPoints,
        maxPoints: 100,
        evidenceCoveragePoints,
        evidenceCoverageMaxPoints: scoringRules.evidenceCoverageMaxPoints,
        inspectedCount,
        totalEvidenceCount,
        precisionPoints,
        precisionMaxPoints: scoringRules.precisionMaxPoints,
        hintsUsed,
        hintPenalty,
        wrongLinkAttempts,
        wrongLinkPenalty,
      },
    },
  };
};
