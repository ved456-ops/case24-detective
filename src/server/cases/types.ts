import type {
  BuildingFloorInfo,
  CaseMetadata,
  EvidenceCategory,
  TransitBenchmark,
} from '../../shared/types/case';

export type ServerEvidenceItem = {
  id: string;
  code: string;
  title: string;
  category: EvidenceCategory;
  location: string;
  teaser: string;
  findings: readonly string[];
  factTags: readonly string[];
};

export type ServerSuspectStatement = {
  id: string;
  suspectId: string;
  text: string;
};

export type ServerSuspect = {
  id: string;
  name: string;
  role: string;
  relationshipToAsset: string;
  initialNote: string;
  statedAlibi: string;
  statements: readonly ServerSuspectStatement[];
};

export type ServerTimelineEvent = {
  id: string;
  timestamp: string;
  actor: string;
  summary: string;
  sourceEvidenceCode: string | null;
  /** When null, visible in baseline timeline; otherwise revealed only after inspecting this evidence ID. */
  requiredEvidenceId: string | null;
};

export type ContradictionRule = {
  id: string;
  statementId: string;
  suspectId: string;
  evidenceId: string;
  deductionSummary: string;
  confrontationResponse: string;
};

export type ProgressiveHint = {
  id: string;
  order: number;
  title: string;
  text: string;
};

export type SupportingEvidenceRules = {
  /** Direct person-specific physical proof required for full 250/250 credit. */
  anchorEvidenceId: string;
  /** Route or method corroboration evidence items that pair with anchor for full 250/250 credit. */
  corroborationEvidenceIds: readonly string[];
  /** Context / clearance evidence items that do not independently incriminate the culprit. */
  contextEvidenceIds: readonly string[];
};

export type ScoringRulesConfig = {
  maxTotalScore: 1000;
  culpritPoints: 500;
  supportingEvidenceMaxPoints: 250;
  supportingFullProofPoints: 250;
  supportingPartialProofPoints: 125;
  supportingWeakCircumstantialPoints: 75;
  contradictionMaxPoints: 150;
  pointsPerContradiction: 50;
  evidenceCoverageMaxPoints: 50;
  precisionMaxPoints: 50;
  hintPenaltyPoints: 15;
  wrongLinkPenaltyPoints: 10;
  gradeThresholds: {
    S: 900;
    A: 750;
    B: 600;
  };
};

export type InnocentClearance = {
  suspectId: string;
  suspectName: string;
  summary: string;
  clearingEvidenceIds: readonly string[];
};

export type CaseRevealData = {
  culpritId: string;
  culpritName: string;
  primaryMotive: string;
  secondaryResentment: string;
  crimeReconstruction: readonly string[];
  epilogue: string;
  innocenceClearances: readonly InnocentClearance[];
};

export type PrivateCaseSolution = {
  culpritId: string;
  contradictions: readonly ContradictionRule[];
  supportingEvidenceRules: SupportingEvidenceRules;
  hints: readonly ProgressiveHint[];
  scoringRules: ScoringRulesConfig;
  reveal: CaseRevealData;
};

export type ServerCaseDefinition = {
  metadata: CaseMetadata;
  incidentSummary: readonly string[];
  floorplan: readonly BuildingFloorInfo[];
  transitBenchmarks: readonly TransitBenchmark[];
  suspects: readonly ServerSuspect[];
  evidence: readonly ServerEvidenceItem[];
  timeline: readonly ServerTimelineEvent[];
  solution: PrivateCaseSolution;
};
