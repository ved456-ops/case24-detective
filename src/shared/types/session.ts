import type {
  InspectedPublicEvidenceItem,
  PublicCaseData,
  PublicTimelineEvent,
} from './case';

export type DetectiveGrade = 'S' | 'A' | 'B' | 'C';

export type VerdictOutcome = 'SOLVED' | 'UNSOLVED';

export type SupportingEvidenceTier =
  | 'FULL_PROOF'
  | 'CIRCUMSTANTIAL_PARTIAL'
  | 'PHYSICAL_PARTIAL'
  | 'WEAK_CIRCUMSTANTIAL'
  | 'NONE'
  | 'INVALID_CULPRIT';

export type PlayerEvidenceCollection = {
  inspectedIds: readonly string[];
  inspectedTimestamps: Record<string, string>;
  inspectedCount: number;
  totalCount: number;
};

export type PlayerContradictionDiscoveries = {
  discoveredIds: readonly string[];
  discoveredTimestamps: Record<string, string>;
  discoveredCount: number;
  totalCount: number;
  wrongAttempts: number;
};

export type PlayerInvestigationState = {
  caseId: string;
  startedAt: string | null;
  updatedAt: string | null;
  inspectedEvidenceIds: readonly string[];
  inspectedEvidenceTimestamps: Record<string, string>;
  discoveredContradictionIds: readonly string[];
  discoveredContradictionTimestamps: Record<string, string>;
  wrongLinkAttempts: number;
  revealedHintIds: readonly string[];
  revealedHintTimestamps: Record<string, string>;
  isLocked: boolean;
};

export type PlayerProgress = {
  caseId: string;
  startedAt: string | null;
  updatedAt: string | null;
  evidence: PlayerEvidenceCollection;
  contradictions: PlayerContradictionDiscoveries;
  hintsUsedCount: number;
  maxHints: number;
  revealedHintIds: readonly string[];
  isLocked: boolean;
};

export type AccusationSubmission = {
  suspectId: string;
  evidenceIds: readonly [string, string];
};

export type ScoreBreakdown = {
  verdict: VerdictOutcome;
  grade: DetectiveGrade;
  totalScore: number;
  maxPossibleScore: 1000;
  components: {
    culpritIdentification: {
      points: number;
      maxPoints: 500;
      correct: boolean;
    };
    supportingEvidence: {
      points: number;
      maxPoints: 250;
      tier: SupportingEvidenceTier;
      reasoning: string;
    };
    contradictionsExposed: {
      points: number;
      maxPoints: 150;
      discoveredCount: number;
      totalCount: number;
    };
    thoroughnessAndPrecision: {
      points: number;
      maxPoints: 100;
      evidenceCoveragePoints: number;
      evidenceCoverageMaxPoints: 50;
      inspectedCount: number;
      totalEvidenceCount: number;
      precisionPoints: number;
      precisionMaxPoints: 50;
      hintsUsed: number;
      hintPenalty: number;
      wrongLinkAttempts: number;
      wrongLinkPenalty: number;
    };
  };
};

export type CurrentCaseResponse = {
  isAuthenticated: boolean;
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
};

export type ProgressResponse = {
  isAuthenticated: boolean;
  caseId: string;
  progress: PlayerProgress | null;
};

export type InspectEvidenceRequest = {
  evidenceId: string;
};

export type InspectEvidenceResponse = {
  caseId: string;
  alreadyInspected: boolean;
  evidence: InspectedPublicEvidenceItem;
  unlockedTimelineEvents: readonly PublicTimelineEvent[];
  progress: PlayerProgress;
};

export type SubmitContradictionRequest = {
  statementId: string;
  evidenceId: string;
};

export type ContradictionEvaluationResponse = {
  caseId: string;
  matched: boolean;
  alreadyDiscovered: boolean;
  contradictionId: string | null;
  statementId: string;
  evidenceId: string;
  deductionSummary: string | null;
  confrontationResponse: string | null;
  feedback: string;
  progress: PlayerProgress;
};
