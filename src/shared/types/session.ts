import type {
  InspectedPublicEvidenceItem,
  PublicCaseData,
  PublicRevealedHint,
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

export type PublicContradictionReveal = {
  id: string;
  statementId: string;
  suspectId: string;
  suspectName: string;
  statementText: string;
  evidenceId: string;
  evidenceCode: string;
  evidenceTitle: string;
  deductionSummary: string;
  confrontationResponse: string;
  discoveredByPlayer: boolean;
};

export type PublicInnocentClearance = {
  suspectId: string;
  suspectName: string;
  summary: string;
  clearingEvidenceIds: readonly string[];
  clearingEvidenceCodes: readonly string[];
};

export type PublicCaseReveal = {
  actualSuspectId: string;
  culpritName: string;
  primaryMotive: string;
  secondaryResentment: string;
  crimeReconstruction: readonly string[];
  epilogue: string;
  completeTimeline: readonly PublicTimelineEvent[];
  contradictionExposures: readonly PublicContradictionReveal[];
  innocenceClearances: readonly PublicInnocentClearance[];
};

export type FinalVerdictResult = {
  caseId: string;
  submittedAt: string;
  submission: AccusationSubmission;
  accusedSuspectName: string;
  selectedEvidenceCodes: readonly [string, string];
  isCorrect: boolean;
  score: ScoreBreakdown;
  reveal: PublicCaseReveal;
  rank?: number | null | undefined;
  totalRankedPlayers?: number | undefined;
};

export type CurrentCaseResponse = {
  isAuthenticated: boolean;
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  finalVerdict: FinalVerdictResult | null;
};

export type SubmitAccusationRequest = AccusationSubmission;

export type SubmitAccusationResponse = {
  caseId: string;
  verdict: FinalVerdictResult;
  progress: PlayerProgress;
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

export type RequestHintRequest = {
  level?: number | undefined;
  hintId?: string | undefined;
};

export type RequestHintResponse = {
  caseId: string;
  alreadyUnlocked: boolean;
  hint: PublicRevealedHint;
  currentLevel: number;
  maxHints: number;
  nextLevel: number | null;
  allHintsUnlocked: boolean;
  hintPenaltyPoints: number;
  progress: PlayerProgress;
};

export type HintsStatusResponse = {
  isAuthenticated: boolean;
  caseId: string;
  currentLevel: number;
  maxHints: number;
  nextLevel: number | null;
  allHintsUnlocked: boolean;
  hintPenaltyPoints: number;
  revealedHints: readonly PublicRevealedHint[];
  progress: PlayerProgress | null;
};

export type LeaderboardEntry = {
  rank: number;
  displayName: string;
  totalScore: number;
  grade: DetectiveGrade;
  verdict: VerdictOutcome;
  completedAt: string;
  isCurrentUser: boolean;
};

export type LeaderboardResponse = {
  isAuthenticated: boolean;
  caseId: string;
  totalPlayers: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  entries: readonly LeaderboardEntry[];
  currentPlayer: LeaderboardEntry | null;
};
